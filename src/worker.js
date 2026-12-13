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
const FARSI_ORIGIN_ARCHIVE = "https://origin-core.github.io/Farsi-Origin/";
const SITE_LASTMOD = "2026-12-13";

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
  const publicTranslations = translations.filter((item) => item?.status === "available" && item.slug);
  const latestTranslationDate = publicTranslations
    .map((item) => item.updatedAt)
    .filter((value) => /^\d{4}-\d{2}-\d{2}$/.test(value || ""))
    .sort()
    .at(-1) || SITE_LASTMOD;
  const routes = [
    {
      path: "/",
      lastmod: SITE_LASTMOD,
      images: [{ src: "/logo.png", title: "RTX GAME؛ پورتال گیمینگ و کامیونیتی فارسی" }],
    },
    {
      path: "/farsisaz-ha",
      lastmod: latestTranslationDate,
      images: publicTranslations.map((item) => ({
        src: item.image,
        title: item.displayTitle || item.gameTitle,
      })).filter((image) => image.src),
    },
    { path: "/dns", lastmod: SITE_LASTMOD },
    { path: "/settings", lastmod: SITE_LASTMOD },
    ...publicTranslations.map((item) => ({
      path: "/farsisaz-ha/" + encodeURIComponent(item.slug),
      lastmod: /^\d{4}-\d{2}-\d{2}$/.test(item.updatedAt || "") ? item.updatedAt : SITE_LASTMOD,
      images: item.image ? [{ src: item.image, title: item.imageAlt || item.displayTitle || item.gameTitle }] : [],
    })),
  ];
  const entries = routes.map((route) => {
    const images = (route.images || []).map((image) => {
      const absoluteImage = new URL(image.src, SITE_ORIGIN).href;
      return "<image:image><image:loc>" + escapeXml(absoluteImage) + "</image:loc><image:title>" +
        escapeXml(image.title || "") + "</image:title></image:image>";
    }).join("");
    return "  <url><loc>" + SITE_ORIGIN + escapeXml(route.path) + "</loc><lastmod>" +
      escapeXml(route.lastmod) + "</lastmod>" + images + "</url>";
  }).join("\n");
  return new Response('<?xml version="1.0" encoding="UTF-8"?>\\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\\n' +
    entries + "\\n</urlset>", {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=300, s-maxage=900",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
function makeSiteSchema() {
  const organizationId = SITE_ORIGIN + "/#organization";
  const websiteId = SITE_ORIGIN + "/#website";
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": websiteId,
        "name": "RTX GAME",
        "alternateName": ["RTX GAME MIX", "RTX GAME MiXO6"],
        "url": SITE_ORIGIN + "/",
        "inLanguage": "fa-IR",
        "description": "پورتال گیمینگ فارسی‌زبان‌ها؛ مخزن فارسی‌ساز بازی‌های PC، راهنمای تنظیمات، ابزار تست اتصال و کامیونیتی RTX GAME.",
        "publisher": { "@id": organizationId },
      },
      {
        "@type": "Organization",
        "@id": organizationId,
        "name": "RTX GAME / MiXO6",
        "url": SITE_ORIGIN + "/",
        "description": "پروژه RTX GAME برای گردآوری فارسی‌سازهای بازی‌های کامپیوتر و ارائه ابزارها و امکانات کامیونیتی گیمرها.",
        "sameAs": [
          "https://github.com/RIDOX-GAMING/RTX-GAME",
          "https://t.me/RTX_GAME_ir",
        ],
      },
    ],
  };
}
function makeBreadcrumbSchema(items, pageUrl) {
  return {
    "@type": "BreadcrumbList",
    "@id": pageUrl + "#breadcrumb",
    "itemListElement": items.map((item, index) => ({
      "@type": "ListItem",
      "position": index + 1,
      "name": item.name,
      "item": item.url,
    })),
  };
}
function makePageSchema(pathname, translations, selected) {
  const baseGraph = makeSiteSchema()["@graph"];
  const pageUrl = SITE_ORIGIN + pathname;
  if (selected) {
    const imageUrl = selected.image ? new URL(selected.image, SITE_ORIGIN).href : SITE_ORIGIN + "/logo.png";
    const downloadId = pageUrl + "#download";
    const page = {
      "@type": "WebPage",
      "@id": pageUrl + "#webpage",
      "url": pageUrl,
      "name": selected.seoTitle || selected.displayTitle || selected.gameTitle,
      "description": selected.seoDescription || selected.description,
      "inLanguage": "fa-IR",
      "dateModified": selected.updatedAt || SITE_LASTMOD,
      "isPartOf": { "@id": SITE_ORIGIN + "/#website" },
      "primaryImageOfPage": { "@type": "ImageObject", "url": imageUrl },
    };
    if (selected.downloadUrl) page.mainEntity = { "@id": downloadId };
    const download = selected.downloadUrl ? {
      "@type": "DataDownload",
      "@id": downloadId,
      "name": selected.fileName || selected.displayTitle,
      "description": selected.description,
      "contentUrl": selected.downloadUrl,
      "encodingFormat": "application/zip",
      "fileSize": selected.fileSizeBytes ? String(selected.fileSizeBytes) + " bytes" : undefined,
      "isAccessibleForFree": true,
      "inLanguage": "fa-IR",
      "author": { "@id": SITE_ORIGIN + "/#organization" },
      "dateModified": selected.updatedAt || SITE_LASTMOD,
    } : null;
    const breadcrumb = makeBreadcrumbSchema([
      { name: "خانه", url: SITE_ORIGIN + "/" },
      { name: "مخزن فارسی‌سازها", url: SITE_ORIGIN + "/farsisaz-ha" },
      { name: selected.displayTitle || selected.gameTitle, url: pageUrl },
    ], pageUrl);
    return {
      "@context": "https://schema.org",
      "@graph": [...baseGraph, page, ...(download ? [download] : []), breadcrumb],
    };
  }
  if (pathname === "/farsisaz-ha") {
    const publicTranslations = translations.filter((item) => item?.status === "available" && item.slug);
    const collection = {
      "@type": "CollectionPage",
      "@id": pageUrl + "#collection",
      "name": "مخزن فارسی‌ساز بازی‌های کامپیوتر | RTX GAME",
      "description": "فهرست فارسی‌سازهای بازی‌های PC از RTX GAME و MiXO6؛ جست‌وجو، مشاهده مشخصات، نسخه سازگار، تصویر و لینک دانلود هر بسته.",
      "url": pageUrl,
      "inLanguage": "fa-IR",
      "dateModified": publicTranslations.map((item) => item.updatedAt || "").sort().at(-1) || SITE_LASTMOD,
      "isPartOf": { "@id": SITE_ORIGIN + "/#website" },
      "mainEntity": {
        "@type": "ItemList",
        "name": "فهرست فارسی‌سازهای منتشرشده RTX GAME",
        "numberOfItems": publicTranslations.length,
        "itemListElement": publicTranslations.map((item, index) => ({
          "@type": "ListItem",
          "position": index + 1,
          "name": item.displayTitle || item.gameTitle,
          "url": SITE_ORIGIN + "/farsisaz-ha/" + encodeURIComponent(item.slug),
        })),
      },
    };
    const breadcrumb = makeBreadcrumbSchema([
      { name: "خانه", url: SITE_ORIGIN + "/" },
      { name: "مخزن فارسی‌سازها", url: pageUrl },
    ], pageUrl);
    return { "@context": "https://schema.org", "@graph": [...baseGraph, collection, breadcrumb] };
  }
  return makeWebPageSchema(pathname, "RTX GAME", "پورتال گیمینگ فارسی‌زبان‌ها");
}
function makeWebPageSchema(pathname, title, description) {
  const pageUrl = SITE_ORIGIN + pathname;
  return {
    "@context": "https://schema.org",
    "@graph": [
      ...makeSiteSchema()["@graph"],
      {
        "@type": "WebPage",
        "@id": pageUrl + "#webpage",
        "name": title,
        "description": description,
        "url": pageUrl,
        "inLanguage": "fa-IR",
        "isPartOf": { "@id": SITE_ORIGIN + "/#website" },
      },
    ],
  };
}
function renderHomeHtml() {
  return '<main lang="fa" dir="rtl">' +
    '<header><h1>RTX GAME؛ پورتال گیمینگ و کامیونیتی فارسی‌زبان‌ها</h1>' +
    '<p>RTX GAME یک پورتال فارسی برای گیمرهای کامپیوتر است. فارسی‌ساز بازی‌ها، راهنمای تنظیمات PC، بررسی پاسخ‌گویی DNS و دسترسی به بخش‌های کامیونیتی را از یک نقطه پیدا کن.</p></header>' +
    '<section><h2>آرشیو فارسی‌ساز بازی‌های کامپیوتر</h2>' +
    '<p>در مخزن فارسی‌سازهای RTX GAME، صفحه اختصاصی هر ترجمه شامل نام بازی، عنوان فارسی، تصویر، نسخه هدف، اندازه فایل، هش SHA-256 و راهنمای نصب است. فایل‌های حجیم در فضای دانلود Supabase نگهداری می‌شوند و اطلاعات و تصویر هر آیتم در مخزن نسخه‌بندی‌شده GitHub قرار دارد.</p>' +
    '<p><a href="/farsisaz-ha">مشاهده مخزن فارسی‌سازهای RTX GAME</a></p>' +
    '<p>برای دیدن یک آرشیو مستقل و مرتبط از ترجمه‌های بازی، <a href="' + FARSI_ORIGIN_ARCHIVE + '" target="_blank" rel="noopener noreferrer">آرشیو فارسی‌ساز Farsi-Origin</a> را هم ببین.</p></section>' +
    '<section><h2>راهنمای تنظیمات و بهینه‌سازی بازی‌های PC</h2>' +
    '<p>راهنماهای RTX GAME موضوع‌هایی مثل تنظیمات گرافیک، پایداری FPS، حساسیت موس، وضوح تصویر، صدا و مدیریت منابع سیستم را برای بازی‌هایی مانند Counter-Strike 2، Rainbow Six Siege، Phasmophobia و Rust پوشش می‌دهند.</p>' +
    '<p><a href="/settings">رفتن به راهنمای تنظیمات بازی</a></p></section>' +
    '<section><h2>تست اتصال و پاسخ‌گویی DNS</h2>' +
    '<p>ابزار شبکه RTX GAME زمان پاسخ درخواست به خود سایت و زمان رفت‌وبرگشت پرس‌وجوی DNS را جداگانه اندازه می‌گیرد. نتایج این ابزار پینگ داخل بازی یا کیفیت کامل اینترنت را تضمین نمی‌کنند؛ فقط برای مقایسه همان مسیرهای آزمایش‌شده هستند.</p>' +
    '<p><a href="/dns">باز کردن ابزار تست DNS و اتصال</a></p></section>' +
    '<section><h2>کامیونیتی و ارتباط با گیمرها</h2>' +
    '<p>RTX GAME در کنار ابزارها و آرشیو فارسی‌سازها، مسیرهایی برای دنبال‌کردن اطلاعیه‌ها و پیدا کردن هم‌تیمی دارد. برای خبرهای انتشار و به‌روزرسانی‌ها می‌توانی کانال رسمی پروژه را دنبال کنی.</p>' +
    '<p><a href="https://t.me/RTX_GAME_ir" target="_blank" rel="noopener noreferrer">کانال تلگرام RTX GAME</a> · <a href="https://origin-core.github.io/MyMiXO6/" target="_blank" rel="noopener noreferrer">هم‌تیمی‌یاب</a></p></section>' +
    '</main>';
}
function renderCatalogHtml(translations) {
  const publicTranslations = translations.filter((item) => item?.status === "available" && item.slug);
  const cards = publicTranslations.map((item) =>
    '<article><a href="/farsisaz-ha/' + encodeURIComponent(item.slug) + '">' +
    '<img src="' + escapeHtml(item.image || "/logo.png") + '" alt="' + escapeHtml(item.imageAlt || ("کاور فارسی‌ساز " + item.gameTitle)) + '" width="360" loading="lazy">' +
    '<h2>فارسی‌ساز ' + escapeHtml(item.gameTitle) + ' (' + escapeHtml(item.localizedTitle) + ')</h2>' +
    '<p>' + escapeHtml(item.shortDescription || item.description) + '</p>' +
    '<span>مشاهده مشخصات و دانلود</span></a></article>'
  ).join("");
  return '<main lang="fa" dir="rtl">' +
    '<nav aria-label="مسیر صفحه"><a href="/">خانه</a> / <span>فارسی‌سازها</span></nav>' +
    '<h1>مخزن فارسی‌ساز بازی‌های کامپیوتر | دانلود ترجمه فارسی PC</h1>' +
    '<p>در آرشیو RTX GAME و MiXO6، فارسی‌سازهای منتشرشده برای بازی‌های کامپیوتر را جست‌وجو کن. هر صفحه شامل نام بازی، عنوان فارسی، کاور، نسخه هدف، مشخصات فایل، هش دانلود و توضیحات نصب همان بسته است.</p>' +
    '<p>برای دیدن ترجمه‌های مرتبط در یک آرشیو دیگر، <a href="' + FARSI_ORIGIN_ARCHIVE + '" target="_blank" rel="noopener noreferrer">مخزن Farsi-Origin</a> را هم بررسی کن.</p>' +
    '<h2>فارسی‌سازهای منتشرشده</h2>' +
    '<section aria-label="فهرست فارسی‌سازها">' + cards + '</section>' +
    '<p><a href="/">بازگشت به پورتال RTX GAME</a></p></main>';
}
function renderDetailHtml(item) {
  const download = item.downloadUrl
    ? '<p><a href="' + escapeHtml(item.downloadUrl) + '" rel="noopener">دانلود ' + escapeHtml(item.fileName || ("فارسی‌ساز " + item.gameTitle)) + '</a></p>'
    : "";
  const installationSteps = Array.isArray(item.installationSteps) ? item.installationSteps : [
    { title: "فایل فشرده را دریافت کن", description: "فایل ZIP را دریافت و در یک پوشه استخراج کن." },
    { title: "راهنمای نصب را بخوان", description: "راهنمای همراه بسته را مرور کن و نسخه سازگار بازی را بررسی کن." },
    { title: "مراحل نصب را دنبال کن", description: "طبق راهنمای همان فارسی‌ساز، مسیر بازی و گزینه‌های نصب را بررسی کن." },
  ];
  const stepsHtml = installationSteps.map((step, index) =>
    '<li><strong>' + (index + 1) + '. ' + escapeHtml(step.title) + '</strong><p>' + escapeHtml(step.description) + '</p></li>'
  ).join("");
  const faqHtml = Array.isArray(item.faq) && item.faq.length
    ? '<section><h2>پرسش‌های متداول درباره فارسی‌ساز ' + escapeHtml(item.gameTitle) + '</h2>' +
      item.faq.map((entry) => '<article><h3>' + escapeHtml(entry.question) + '</h3><p>' + escapeHtml(entry.answer) + '</p></article>').join("") +
      '</section>'
    : "";
  const compatibility = item.compatibilityNote
    ? '<p><strong>سازگاری نسخه:</strong> ' + escapeHtml(item.compatibilityNote) + '</p>'
    : "";
  const signature = item.signatureStatus
    ? '<li>وضعیت امضای نصب‌کننده: ' + escapeHtml(item.signatureStatus) + '</li>'
    : "";
  return '<main lang="fa" dir="rtl"><nav aria-label="مسیر صفحه"><a href="/">خانه</a> / <a href="/farsisaz-ha">مخزن فارسی‌سازها</a> / <span>' + escapeHtml(item.gameTitle) + '</span></nav>' +
    '<article><h1>دانلود فارسی‌ساز ' + escapeHtml(item.gameTitle) + ' (' + escapeHtml(item.localizedTitle) + ') برای کامپیوتر</h1>' +
    '<img src="' + escapeHtml(item.image || "/logo.png") + '" alt="' + escapeHtml(item.imageAlt || ("کاور فارسی‌ساز " + item.gameTitle)) + '" width="960" loading="eager">' +
    '<p>' + escapeHtml(item.description) + '</p>' + compatibility +
    '<h2>مشخصات فارسی‌ساز</h2><ul>' +
    '<li>بازی: ' + escapeHtml(item.gameTitle) + '</li><li>عنوان فارسی: ' + escapeHtml(item.localizedTitle) + '</li>' +
    '<li>زبان: ' + escapeHtml(item.language || "فارسی") + '</li>' +
    '<li>پلتفرم: ' + escapeHtml(item.platform || "Windows / PC") + '</li>' +
    '<li>نسخه هدف: ' + escapeHtml(item.version || "نامشخص") + '</li>' +
    '<li>نام فایل: ' + escapeHtml(item.fileName || "") + '</li>' +
    '<li>حجم فایل: ' + escapeHtml(item.fileSizeBytes ? (item.fileSizeBytes / (1024 * 1024)).toFixed(2) + " MB" : "نامشخص") + '</li>' +
    '<li>سازنده: ' + escapeHtml(item.author || "MiXO6") + '</li>' + signature + '</ul>' +
    '<h2>راهنمای نصب فارسی‌ساز</h2><ol>' + stepsHtml + '</ol>' +
    faqHtml + download +
    '<p>آرشیو مرتبط: <a href="' + FARSI_ORIGIN_ARCHIVE + '" target="_blank" rel="noopener noreferrer">Farsi-Origin؛ آرشیو فارسی‌ساز بازی‌ها</a>.</p>' +
    '<p><a href="/farsisaz-ha">بازگشت به مخزن فارسی‌سازهای RTX GAME</a></p></article></main>';
}
function renderDnsHtml() {
  return '<main lang="fa" dir="rtl"><nav><a href="/">خانه</a> / <span>تست اتصال</span></nav>' +
    '<h1>تست DNS و بررسی اتصال اینترنت برای گیمرها</h1>' +
    '<p>ابزار Network Lab در RTX GAME دو نوع بررسی مستقل دارد: چهار درخواست کوتاه به خود سایت برای اندازه‌گیری زمان پاسخ صفحه و تست جداگانه آدرس‌های DNS با پرس‌وجوهای TCP/53 از مسیر Edge کلادفلر.</p>' +
    '<h2>چهار درخواست به سایت</h2><p>میانگین زمان پاسخ درخواست‌ها و نوسان بین نمونه‌ها را نشان می‌دهد. این نتیجه فقط پاسخ‌گویی مسیر تا RTX GAME را اندازه می‌گیرد.</p>' +
    '<h2>مقایسه آدرس‌های DNS</h2><p>برای هر آدرس پنج درخواست DNS اجرا می‌شود و میانگین زمان پاسخ، کمینه، بیشینه و jitter گزارش می‌شود. این تست از Edge کلادفلر تا resolver انجام می‌شود، نه از دستگاه کاربر تا سرور بازی.</p>' +
    '<h2>تفسیر نتیجه</h2><p>عدد DNS RTT معادل پینگ داخل بازی نیست و تغییر DNS لزوماً پینگ را کاهش نمی‌دهد. برای مقایسه منصفانه، تست‌ها را در شرایط مشابه تکرار کن.</p>' +
    '<p><a href="/settings">راهنمای تنظیمات بازی</a> · <a href="/">بازگشت به RTX GAME</a></p></main>';
}
function renderSettingsHtml() {
  return '<main lang="fa" dir="rtl"><nav><a href="/">خانه</a> / <span>راهنمای تنظیمات بازی</span></nav>' +
    '<h1>راهنمای تنظیمات بازی‌های کامپیوتر و بهبود تجربه گیمینگ</h1>' +
    '<p>بخش تنظیمات RTX GAME نکته‌های کاربردی برای تنظیم تصویر، FPS، موس، صدا، گزینه‌های اجرا و مدیریت منابع سیستم را برای بازی‌های منتخب PC گردآوری می‌کند.</p>' +
    '<section><h2>Counter-Strike 2 (CS2)</h2><p>تنظیمات گرافیک و FPS، حساسیت موس، رزولوشن و نسبت تصویر، ViewModel، Launch Options، صدای بازی و وضعیت اتصال.</p></section>' +
    '<section><h2>Rainbow Six Siege</h2><p>تنظیمات گرافیک، پایداری فریم، حساسیت موس و صدای محیط برای تجربه قابل‌کنترل‌تر بازی.</p></section>' +
    '<section><h2>Phasmophobia</h2><p>نکته‌های گرافیک، سایه‌ها، FPS و صدای محیط برای تجربه روان‌تر بازی.</p></section>' +
    '<section><h2>Rust</h2><p>تنظیمات گرافیک، سایه‌ها، فاصله دید، FPS و مدیریت اتصال اینترنت.</p></section>' +
    '<p>هر سیستم شرایط متفاوتی دارد؛ تنظیمات را مرحله‌به‌مرحله تغییر بده و نتیجه را با سخت‌افزار و سلیقه خودت بسنج.</p>' +
    '<p><a href="/dns">ابزار تست DNS</a> · <a href="/farsisaz-ha">مخزن فارسی‌سازها</a></p></main>';
}

async function getPageSeo(pathname, env, requestUrl) {
  const translations = await readTranslations(env, requestUrl);
  const publicTranslations = translations.filter((item) => item?.status === "available" && item.slug);
  const baseTitle = "RTX GAME | پورتال گیمینگ، فارسی‌ساز بازی و کامیونیتی";
  const baseDescription = "RTX GAME پورتال فارسی گیمرهای PC است: آرشیو فارسی‌ساز بازی، راهنمای تنظیمات CS2 و R6، تست پاسخ DNS، ابزارها و مسیرهای ارتباط با کامیونیتی.";
  const base = {
    title: baseTitle,
    description: baseDescription,
    canonical: SITE_ORIGIN + "/",
    image: SITE_ORIGIN + "/logo.png",
    schema: makeWebPageSchema("/", baseTitle, baseDescription),
    prerender: renderHomeHtml(),
    ogType: "website",
    imageAlt: "نشان RTX GAME؛ پورتال گیمینگ فارسی‌زبان‌ها",
  };
  if (pathname === "/" || pathname === "/rtx-game-mix") return base;
  if (pathname === "/dns") {
    const title = "تست DNS و بررسی اتصال اینترنت برای گیمرها | RTX GAME";
    const description = "زمان پاسخ چهار درخواست به سایت و تست DNS با TCP/53 را در RTX GAME مقایسه کن؛ همراه میانگین، jitter و توضیح دقیق معنی نتایج.";
    return {
      title, description, canonical: SITE_ORIGIN + "/dns",
      image: SITE_ORIGIN + "/logo.png",
      schema: makeWebPageSchema(pathname, title, description),
      prerender: renderDnsHtml(),
      ogType: "website",
      imageAlt: "ابزار Network Lab و تست DNS در RTX GAME",
    };
  }
  if (pathname === "/settings") {
    const title = "راهنمای تنظیمات بازی PC؛ CS2، R6، Phasmophobia و Rust | RTX GAME";
    const description = "راهنمای تنظیمات Counter-Strike 2، Rainbow Six Siege، Phasmophobia و Rust؛ نکته‌های FPS، گرافیک، موس، صدا، Launch Options و اتصال.";
    return {
      title, description, canonical: SITE_ORIGIN + "/settings",
      image: SITE_ORIGIN + "/logo.png",
      schema: makeWebPageSchema(pathname, title, description),
      prerender: renderSettingsHtml(),
      ogType: "website",
      imageAlt: "راهنمای تنظیمات بازی‌های کامپیوتر در RTX GAME",
    };
  }
  if (pathname === "/farsisaz-ha") {
    const latestImage = publicTranslations.find((item) => item.image)?.image || "/logo.png";
    const title = "دانلود فارسی‌ساز بازی‌های PC؛ مخزن RTX GAME و MiXO6";
    const description = "آرشیو فارسی‌ساز بازی‌های کامپیوتر در RTX GAME؛ جست‌وجوی نام بازی و عنوان فارسی، مشاهده نسخه سازگار، تصویر، مشخصات ZIP، هش SHA-256 و راهنمای نصب.";
    return {
      title, description,
      canonical: SITE_ORIGIN + "/farsisaz-ha",
      image: new URL(latestImage, SITE_ORIGIN).href,
      schema: makePageSchema(pathname, publicTranslations, null),
      prerender: renderCatalogHtml(publicTranslations),
      ogType: "website",
      imageAlt: "مخزن فارسی‌ساز بازی‌های PC در RTX GAME",
    };
  }
  if (pathname.startsWith("/farsisaz-ha/")) {
    let slug;
    try {
      slug = decodeURIComponent(pathname.slice("/farsisaz-ha/".length));
    } catch {
      return null;
    }
    const selected = publicTranslations.find((item) => item.slug === slug);
    if (!selected) return null;
    const canonical = SITE_ORIGIN + "/farsisaz-ha/" + encodeURIComponent(selected.slug);
    return {
      title: selected.seoTitle || ((selected.displayTitle || selected.gameTitle) + " | RTX GAME"),
      description: selected.seoDescription || selected.description,
      canonical,
      image: selected.image ? new URL(selected.image, SITE_ORIGIN).href : SITE_ORIGIN + "/logo.png",
      schema: makePageSchema("/farsisaz-ha/" + encodeURIComponent(selected.slug), publicTranslations, selected),
      prerender: renderDetailHtml(selected),
      ogType: "article",
      imageAlt: selected.imageAlt || ("کاور فارسی‌ساز " + selected.gameTitle),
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
    .on('meta[property="og:image:alt"]', { element(element) { element.setAttribute("content", metadata.imageAlt || metadata.title); } })
    .on('meta[property="og:type"]', { element(element) { element.setAttribute("content", metadata.ogType || "website"); } })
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
