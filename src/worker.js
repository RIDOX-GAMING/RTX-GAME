import { connect } from "cloudflare:sockets";

// Fixed allowlist: this endpoint is intentionally not an arbitrary TCP proxy.
const DNS_TARGETS = Object.freeze({
  "vanilla-primary": "194.146.68.68",
  "vanilla-secondary": "194.146.68.66",
  "uae-primary": "2.10.148.72",
  "uae-secondary": "2.50.155.186",
});

const ATTEMPTS = 5;
const SOCKET_TIMEOUT_MS = 2800;
const READ_TIMEOUT_MS = 2800;

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function withTimeout(promise, timeoutMs, message) {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(message)), timeoutMs);
    }),
  ]).finally(() => clearTimeout(timer));
}

function makeDnsQuery(domain) {
  const idBytes = new Uint8Array(2);
  crypto.getRandomValues(idBytes);
  const id = (idBytes[0] << 8) | idBytes[1];

  const labels = domain.split(".");
  const nameParts = [];
  for (const label of labels) {
    const encoded = new TextEncoder().encode(label);
    if (!encoded.length || encoded.length > 63) throw new Error("Invalid DNS label");
    nameParts.push(new Uint8Array([encoded.length]), encoded);
  }
  nameParts.push(new Uint8Array([0]));

  const nameLength = nameParts.reduce((sum, part) => sum + part.length, 0);
  const packet = new Uint8Array(12 + nameLength + 4);
  const view = new DataView(packet.buffer);

  view.setUint16(0, id);
  view.setUint16(2, 0x0100); // Standard recursive query
  view.setUint16(4, 1); // QDCOUNT
  view.setUint16(6, 0);
  view.setUint16(8, 0);
  view.setUint16(10, 0);

  let offset = 12;
  for (const part of nameParts) {
    packet.set(part, offset);
    offset += part.length;
  }
  view.setUint16(offset, 1); // QTYPE A
  view.setUint16(offset + 2, 1); // QCLASS IN

  return { id, packet };
}

function frameDnsTcpPacket(packet) {
  const frame = new Uint8Array(packet.length + 2);
  frame[0] = (packet.length >> 8) & 0xff;
  frame[1] = packet.length & 0xff;
  frame.set(packet, 2);
  return frame;
}

async function readDnsTcpResponse(reader, timeoutMs) {
  let buffer = new Uint8Array(0);
  let expectedLength = null;
  const deadline = Date.now() + timeoutMs;

  while (expectedLength === null || buffer.length < expectedLength) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) throw new Error("DNS response timed out");

    const { value, done } = await withTimeout(
      reader.read(),
      remaining,
      "DNS response timed out",
    );
    if (done) throw new Error("DNS server closed the connection before replying");

    if (value?.length) {
      const merged = new Uint8Array(buffer.length + value.length);
      merged.set(buffer);
      merged.set(value, buffer.length);
      buffer = merged;
    }

    if (expectedLength === null && buffer.length >= 2) {
      const payloadLength = (buffer[0] << 8) | buffer[1];
      if (payloadLength < 12 || payloadLength > 4096) {
        throw new Error("Invalid DNS TCP frame length");
      }
      expectedLength = payloadLength + 2;
    }
  }

  return buffer.slice(2, expectedLength);
}

async function queryDnsOverTcp(ip, domain) {
  const socket = connect({ hostname: ip, port: 53 }, { secureTransport: "off" });
  let reader;
  let writer;

  try {
    await withTimeout(socket.opened, SOCKET_TIMEOUT_MS, "DNS TCP connection timed out");
    reader = socket.readable.getReader();
    writer = socket.writable.getWriter();

    const { id, packet } = makeDnsQuery(domain);
    const frame = frameDnsTcpPacket(packet);
    const startedAt = performance.now();

    await withTimeout(writer.write(frame), READ_TIMEOUT_MS, "Could not send DNS query");
    const response = await readDnsTcpResponse(reader, READ_TIMEOUT_MS);
    const elapsedMs = performance.now() - startedAt;

    if (response.length < 12) throw new Error("Incomplete DNS response");

    const view = new DataView(response.buffer, response.byteOffset, response.byteLength);
    const responseId = view.getUint16(0);
    const flags = view.getUint16(2);
    const responseCode = flags & 0x000f;

    if (responseId !== id || (flags & 0x8000) === 0) {
      throw new Error("Invalid DNS response");
    }
    // NXDOMAIN (3) is a valid DNS response for our unique probe hostname.
    if (responseCode !== 0 && responseCode !== 3) {
      throw new Error(`DNS returned response code ${responseCode}`);
    }

    return Number(elapsedMs.toFixed(1));
  } finally {
    try { writer?.releaseLock(); } catch { /* already released */ }
    try { reader?.releaseLock(); } catch { /* already released */ }
    try { await socket.close(); } catch { /* socket already closed */ }
  }
}

function calculateMetrics(samples) {
  const average = samples.reduce((sum, value) => sum + value, 0) / samples.length;
  const differences = samples.slice(1).map((value, index) => Math.abs(value - samples[index]));
  const jitter = differences.length
    ? differences.reduce((sum, value) => sum + value, 0) / differences.length
    : 0;

  return {
    averageMs: Number(average.toFixed(1)),
    jitterMs: Number(jitter.toFixed(1)),
    minMs: Number(Math.min(...samples).toFixed(1)),
    maxMs: Number(Math.max(...samples).toFixed(1)),
  };
}

async function handleDnsTest(request, url) {
  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed" }, 405);
  }

  const origin = request.headers.get("Origin");
  if (origin && origin !== url.origin) {
    return jsonResponse({ ok: false, error: "Origin not allowed" }, 403);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: "Invalid JSON body" }, 400);
  }

  const serverId = typeof body?.serverId === "string" ? body.serverId : "";
  const ip = DNS_TARGETS[serverId];
  if (!ip) {
    return jsonResponse({ ok: false, error: "Unknown DNS server" }, 400);
  }

  const samples = [];
  const failures = [];

  for (let index = 0; index < ATTEMPTS; index += 1) {
    // Unique labels reduce the chance of returning a cached positive answer.
    const nonce = crypto.randomUUID().replaceAll("-", "").slice(0, 12);
    const domain = `rtx-probe-${nonce}.example.com`;
    try {
      samples.push(await queryDnsOverTcp(ip, domain));
    } catch (error) {
      failures.push(error instanceof Error ? error.message : "DNS query failed");
    }
  }

  if (!samples.length) {
    return jsonResponse({
      ok: false,
      serverId,
      ip,
      error: failures[0] || "DNS server did not respond over TCP/53",
      successCount: 0,
      attempts: ATTEMPTS,
    }, 502);
  }

  return jsonResponse({
    ok: true,
    serverId,
    ip,
    transport: "TCP/53",
    successCount: samples.length,
    attempts: ATTEMPTS,
    samplesMs: samples,
    failures: failures.length,
    ...calculateMetrics(samples),
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/dns-test") {
      return handleDnsTest(request, url);
    }

    return env.ASSETS.fetch(request);
  },
};
