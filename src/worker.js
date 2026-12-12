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


const SITE_ORIGIN = "https://rtx-game.rtx-game.workers.dev";
const TRANSLATIONS_MANIFEST = "/translations/manifest.json";

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char]);
}
function escapeXml(value) {
  return String(value ?? "").replace(/[<>&'"]/g, (char) => ({
    "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;",
  })[char]);
}
async function readTranslations(env, requestUrl) {
  try {
    const manifestUrl = new URL(TRANSLATIONS_MANIFEST, requestUrl);
    const response = await env.ASSETS.fetch(new Request(manifestUrl, {
      headers: { Accept: "application/json" },
    }));
    if (!response.ok) return [];
    const manifest = await response.json();
    return Array.isArray(manifest.translations) ? manifest.translations : [];
  } catch {
    return [];
  }
}
function buildSitemap(translations) {
  const siteLastmod = "2026-12-12";
  const publicTranslations = translations.filter((item) => item?.status === "available" && item.slug);
  const routes = [
    { path: "/", lastmod: siteLastmod },
    { path: "/farsisaz-ha", lastmod: siteLastmod },
    { path: "/dns", lastmod: siteLastmod },
    { path: "/settings", lastmod: siteLastmod },
    ...publicTranslations.map((item) => ({
      path: "/farsisaz-ha/" + encodeURIComponent(item.slug),
      lastmod: /^\d{4}-\d{2}-\d{2}$/.test(item.updatedAt || "") ? item.updatedAt : siteLastmod,
    })),
  ];
  const entries = routes.map((route) =>
    "  <url><loc>" + SITE_ORIGIN + escapeXml(route.path) + "</loc><lastmod>" +
    escapeXml(route.lastmod) + "</lastmod></url>"
  ).join("\n");
  return new Response('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    entries + "\n</urlset>", {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=300, s-maxage=900",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
function makeSiteSchema() {
  return {
    "@context": "https://schema.org", "@type": "WebSite",
    "name": "RTX GAME MIX", "alternateName": ["RTX GAME", "RTX GAME MiXO6"],
    "url": SITE_ORIGIN + "/", "inLanguage": "fa-IR",
    "description": "RTX GAME MIX؛ مخزن فارسی‌ساز بازی‌های کامپیوتر و کامیونیتی گیمینگ MiXO6.",
    "publisher": {
      "@type": "Organization", "name": "RTX GAME MIX / MiXO6",
      "url": SITE_ORIGIN + "/",
      "sameAs": ["https://github.com/RIDOX-GAMING/RTX-GAME", "https://t.me/RTX_GAME_ir"],
    },
  };
}
function makePageSchema(pathname, translations, selected) {
  if (selected) {
    return {
      "@context": "https://schema.org", "@type": "SoftwareApplication",
      "name": selected.displayTitle || ("فارسی‌ساز " + selected.gameTitle),
      "alternateName": [selected.gameTitle, selected.localizedTitle],
      "description": selected.seoDescription || selected.description,
      "url": SITE_ORIGIN + pathname,
      "image": selected.image ? new URL(selected.image, SITE_ORIGIN).href : SITE_ORIGIN + "/logo.png",
      "operatingSystem": selected.platform || "Windows",
      "applicationCategory": "UtilitiesApplication", "inLanguage": "fa-IR",
      "author": { "@type": "Organization", "name": selected.author || "MiXO6" },
      "fileSize": selected.fileSizeBytes ? String(selected.fileSizeBytes) + " bytes" : undefined,
    };
  }
  if (pathname === "/farsisaz-ha") {
    return {
      "@context": "https://schema.org", "@type": "CollectionPage",
      "name": "مخزن فارسی‌ساز بازی‌ها | RTX GAME MIX",
      "description": "آرشیو فارسی‌سازهای بازی‌های PC از RTX GAME و MiXO6.",
      "url": SITE_ORIGIN + pathname, "inLanguage": "fa-IR",
      "mainEntity": {
        "@type": "ItemList", "numberOfItems": translations.length,
        "itemListElement": translations.map((item, index) => ({
          "@type": "ListItem", "position": index + 1,
          "url": SITE_ORIGIN + "/farsisaz-ha/" + encodeURIComponent(item.slug),
          "name": item.displayTitle || item.gameTitle,
        })),
      },
    };
  }
  return makeSiteSchema();
}
function makeWebPageSchema(pathname, title, description) {
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "name": title,
    "description": description,
    "url": SITE_ORIGIN + pathname,
    "inLanguage": "fa-IR",
    "isPartOf": {
      "@type": "WebSite",
      "name": "RTX GAME MIX",
      "url": SITE_ORIGIN + "/",
    },
  };
}
function renderHomeHtml() {
  return '<main lang="fa" dir="rtl"><h1>RTX GAME MIX؛ فارسی‌ساز بازی و راهنمای گیمینگ</h1>' +
    '<p>RTX GAME MIX مخزن فارسی‌ساز بازی‌های کامپیوتر از MiXO6 است. ترجمه‌های فارسی بازی‌ها را پیدا کن، راهنمای تنظیمات گیمینگ را بخوان و اتصال اینترنتت را بررسی کن.</p>' +
    '<p><a href="/farsisaz-ha">مشاهده مخزن فارسی‌سازها</a></p>' +
    '<p><a href="/settings">راهنمای تنظیمات بازی</a> · <a href="/dns">ابزار تست DNS و اتصال</a></p>' +
    '<p>RTX GAME MIX فضای ابزارها و کامیونیتی گیمرهای فارسی‌زبان است.</p></main>';
}
function renderCatalogHtml(translations) {
  const publicTranslations = translations.filter((item) => item?.status === "available" && item.slug);
  const cards = publicTranslations.map((item) =>
    '<article><a href="/farsisaz-ha/' + encodeURIComponent(item.slug) + '">' +
    '<img src="' + escapeHtml(item.image || "/logo.png") + '" alt="تصویر فارسی‌ساز ' + escapeHtml(item.gameTitle) + '" width="360" loading="lazy">' +
    '<h2>فارسی‌ساز ' + escapeHtml(item.gameTitle) + ' (' + escapeHtml(item.localizedTitle) + ')</h2>' +
    '<p>' + escapeHtml(item.shortDescription || item.description) + '</p>' +
    '<span>مشاهده مشخصات و دانلود</span></a></article>'
  ).join("");
  return '<main lang="fa" dir="rtl"><h1>مخزن فارسی‌ساز بازی‌ها | RTX GAME MIX</h1>' +
    '<p>دانلود فارسی‌ساز بازی‌های کامپیوتر، تصاویر، مشخصات نسخه و راهنمای نصب از مخزن MiXO6.</p>' +
    '<section aria-label="فهرست فارسی‌سازها">' + cards + '</section></main>';
}
function renderDetailHtml(item) {
  const download = item.downloadUrl
    ? '<p><a href="' + escapeHtml(item.downloadUrl) + '" download="' + escapeHtml(item.fileName) + '">دانلود فارسی‌ساز ' + escapeHtml(item.gameTitle) + '</a></p>'
    : "";
  return '<main lang="fa" dir="rtl"><nav><a href="/">خانه</a> / <a href="/farsisaz-ha">فارسی‌سازها</a></nav>' +
    '<article><h1>دانلود فارسی‌ساز ' + escapeHtml(item.gameTitle) + ' (' + escapeHtml(item.localizedTitle) + ')</h1>' +
    '<img src="' + escapeHtml(item.image || "/logo.png") + '" alt="تصویر فارسی‌ساز ' + escapeHtml(item.gameTitle) + '" width="800">' +
    '<p>' + escapeHtml(item.description) + '</p><h2>مشخصات فارسی‌ساز</h2><ul>' +
    '<li>بازی: ' + escapeHtml(item.gameTitle) + '</li><li>زبان: فارسی</li>' +
    '<li>پلتفرم: ' + escapeHtml(item.platform || "Windows / PC") + '</li>' +
    '<li>نسخه: ' + escapeHtml(item.version || "1.0") + '</li>' +
    '<li>فایل: ' + escapeHtml(item.fileName || "") + '</li></ul>' +
    '<h2>راهنمای نصب فارسی‌ساز</h2><p>فایل ZIP را دریافت و استخراج کنید، سپس فایل نصب را اجرا کنید و مراحل نصب را دنبال کنید.</p>' +
    download + '<p><a href="/farsisaz-ha">بازگشت به مخزن فارسی‌سازها</a></p></article></main>';
}
function renderDnsHtml() {
  return '<main lang="fa" dir="rtl"><h1>تست DNS و اتصال اینترنت برای گیمرها</h1>' +
    '<p>با ابزار RTX GAME MIX زمان پاسخ و نوسان سرورهای DNS را بررسی کن و اتصال اینترنتت را برای بازی آنلاین مقایسه کن.</p>' +
    '<h2>مقایسه سرورهای DNS</h2><p>سرورهای Vanilla و UAE را جداگانه تست کن و میانگین زمان پاسخ و نوسان اتصال را ببین.</p>' +
    '<p>این تست برای مقایسه پاسخ‌گویی DNS است و نتیجه آن تضمین‌کننده کاهش پینگ داخل بازی نیست.</p></main>';
}
function renderSettingsHtml() {
  return '<main lang="fa" dir="rtl"><h1>راهنمای تنظیمات بازی و بهبود FPS</h1>' +
    '<p>راهنمای تنظیمات بازی‌های کامپیوتری در RTX GAME MIX؛ نکته‌هایی برای FPS، گرافیک، سنس موس، صدا و اینترنت.</p>' +
    '<h2>بازی‌های تحت پوشش</h2><ul><li>Counter-Strike 2</li><li>Rainbow Six Siege</li><li>Phasmophobia</li><li>Rust</li></ul>' +
    '<p>تنظیمات پیشنهادی را با توجه به سیستم و سلیقه خودت بررسی کن؛ یک تنظیم ثابت برای همه سیستم‌ها مناسب نیست.</p></main>';
}
async function getPageSeo(pathname, env, requestUrl) {
  const translations = await readTranslations(env, requestUrl);
  const base = {
    title: "RTX GAME MIX | فارسی‌ساز بازی و راهنمای گیمینگ",
    description: "RTX GAME MIX؛ مخزن فارسی‌ساز بازی‌های کامپیوتر از MiXO6، راهنمای تنظیمات بازی‌های PC، ابزار تست DNS و کامیونیتی گیمرهای فارسی‌زبان.",
    canonical: SITE_ORIGIN + "/", image: SITE_ORIGIN + "/logo.png",
    schema: makeSiteSchema(), prerender: renderHomeHtml(),
  };
  if (pathname === "/" || pathname === "/rtx-game-mix") return base;
  if (pathname === "/dns") {
    const title = "تست DNS و اتصال اینترنت برای گیمرها | RTX GAME MIX";
    const description = "با ابزار تست DNS در RTX GAME MIX زمان پاسخ و نوسان سرورهای DNS را مقایسه کن و اتصال اینترنتت را برای بازی آنلاین بررسی کن.";
    return {
      title, description, canonical: SITE_ORIGIN + "/dns",
      image: SITE_ORIGIN + "/logo.png",
      schema: makeWebPageSchema(pathname, title, description),
      prerender: renderDnsHtml(),
    };
  }
  if (pathname === "/settings") {
    const title = "راهنمای تنظیمات بازی و بهبود FPS | RTX GAME MIX";
    const description = "راهنمای تنظیمات بازی‌های Counter-Strike 2، Rainbow Six Siege، Phasmophobia و Rust؛ نکته‌های FPS، گرافیک، سنس موس، صدا و اینترنت.";
    return {
      title, description, canonical: SITE_ORIGIN + "/settings",
      image: SITE_ORIGIN + "/logo.png",
      schema: makeWebPageSchema(pathname, title, description),
      prerender: renderSettingsHtml(),
    };
  }
  if (pathname === "/farsisaz-ha") {
    return {
      title: "مخزن فارسی‌ساز بازی‌ها | دانلود فارسی‌ساز PC - RTX GAME MIX",
      description: "مخزن فارسی‌سازهای بازی در RTX GAME MIX و MiXO6؛ دانلود ترجمه فارسی بازی‌های کامپیوتر، جست‌وجو، مشاهده تصاویر، نسخه‌ها، مشخصات فایل و راهنمای نصب.",
      canonical: SITE_ORIGIN + "/farsisaz-ha",
      image: SITE_ORIGIN + "/translations/double-dealers.webp",
      schema: makePageSchema(pathname, translations, null),
      prerender: renderCatalogHtml(translations),
    };
  }
  if (pathname.startsWith("/farsisaz-ha/")) {
    const slug = decodeURIComponent(pathname.slice("/farsisaz-ha/".length));
    const selected = translations.find((item) => item.slug === slug && item.status === "available");
    if (!selected) return null;
    return {
      title: selected.seoTitle || ((selected.displayTitle || selected.gameTitle) + " | RTX GAME MIX"),
      description: selected.seoDescription || selected.description,
      canonical: SITE_ORIGIN + "/farsisaz-ha/" + encodeURIComponent(selected.slug),
      image: selected.image ? new URL(selected.image, SITE_ORIGIN).href : SITE_ORIGIN + "/logo.png",
      schema: makePageSchema(pathname, translations, selected),
      prerender: renderDetailHtml(selected),
    };
  }
  return null;
}
function applyPageSeo(response, metadata) {
  if (!metadata || !response.ok) return response;
  const contentType = response.headers.get("Content-Type") || "";
  if (!contentType.includes("text/html")) return response;
  const schemaText = JSON.stringify(metadata.schema || makeSiteSchema()).replace(/</g, "\\u003c");
  return new HTMLRewriter()
    .on("title", { element(element) { element.setInnerContent(metadata.title); } })
    .on('meta[name="description"]', { element(element) { element.setAttribute("content", metadata.description); } })
    .on('link[rel="canonical"]', { element(element) { element.setAttribute("href", metadata.canonical); } })
    .on('meta[property="og:site_name"]', { element(element) { element.setAttribute("content", "RTX GAME MIX"); } })
    .on('meta[property="og:title"]', { element(element) { element.setAttribute("content", metadata.title); } })
    .on('meta[property="og:description"]', { element(element) { element.setAttribute("content", metadata.description); } })
    .on('meta[property="og:url"]', { element(element) { element.setAttribute("content", metadata.canonical); } })
    .on('meta[property="og:image"]', { element(element) { element.setAttribute("content", metadata.image); } })
    .on('meta[name="twitter:title"]', { element(element) { element.setAttribute("content", metadata.title); } })
    .on('meta[name="twitter:description"]', { element(element) { element.setAttribute("content", metadata.description); } })
    .on('meta[name="twitter:image"]', { element(element) { element.setAttribute("content", metadata.image); } })
    .on('meta[name="twitter:card"]', { element(element) { element.setAttribute("content", "summary_large_image"); } })
    .on('script[type="application/ld+json"]', { element(element) { element.setInnerContent(schemaText); } })
    .on("#root", { element(element) { element.setInnerContent(metadata.prerender || "", { html: true }); } })
    .transform(response);
}
function withXRobotsTag(response, value) {
  const headers = new Headers(response.headers);
  headers.set("X-Robots-Tag", value);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
function isNoindexPath(pathname) {
  return ["/login", "/register", "/profile", "/chat", "/configs"].some((path) =>
    pathname === path || pathname.startsWith(path + "/")
  );
}
async function handlePublicRoutes(request, env) {
  const url = new URL(request.url);
  if (request.method !== "GET" && request.method !== "HEAD") return env.ASSETS.fetch(request);

  if (url.pathname === "/games" || url.pathname === "/games/") {
    return Response.redirect(SITE_ORIGIN + "/farsisaz-ha", 301);
  }
  if (url.pathname === "/rtx-game-mix" || url.pathname === "/rtx-game-mix/") {
    return Response.redirect(SITE_ORIGIN + "/", 301);
  }
  if (url.pathname.length > 1 && url.pathname.endsWith("/")) {
    const canonicalUrl = new URL(url);
    canonicalUrl.pathname = canonicalUrl.pathname.replace(/\/+$/, "");
    return Response.redirect(canonicalUrl.toString(), 301);
  }
  if (url.pathname === "/sitemap.xml") return buildSitemap(await readTranslations(env, url));

  const isTranslationDetail = url.pathname.startsWith("/farsisaz-ha/");
  const isSeoPage =
    url.pathname === "/" ||
    url.pathname === "/farsisaz-ha" ||
    url.pathname === "/dns" ||
    url.pathname === "/settings" ||
    isTranslationDetail;

  if (isNoindexPath(url.pathname)) {
    const response = await env.ASSETS.fetch(request);
    return withXRobotsTag(response, "noindex, nofollow");
  }

  if (!isSeoPage) {
    return env.ASSETS.fetch(request);
  }

  const metadata = await getPageSeo(url.pathname, env, url);
  if (isTranslationDetail && !metadata) {
    return new Response("صفحه موردنظر پیدا نشد.", {
      status: 404,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "X-Robots-Tag": "noindex, nofollow",
        "Cache-Control": "public, max-age=60",
      },
    });
  }
  const response = await env.ASSETS.fetch(request);
  return applyPageSeo(response, metadata);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/dns-test") {
      return handleDnsTest(request, url);
    }

    return handlePublicRoutes(request, env);
  },
};
