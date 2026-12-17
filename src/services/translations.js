const MANIFEST_URL = "/translations/manifest.json";

export async function fetchTranslations(signal) {
  const response = await fetch(MANIFEST_URL, {
    signal,
    cache: "no-store",
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    throw new Error("مخزن فارسی‌سازها در دسترس نیست.");
  }

  const manifest = await response.json();
  if (!Array.isArray(manifest.translations)) {
    throw new Error("ساختار مخزن فارسی‌سازها معتبر نیست.");
  }

  return manifest.translations;
}

export function updatePageSeo({ title, description, canonical, image, keywords }) {
  if (title) document.title = title;

  const setMeta = (selector, attribute, value) => {
    if (!value) return;
    let element = document.head.querySelector(selector);
    if (!element) {
      element = document.createElement("meta");
      const match = selector.match(/\[(name|property)="([^"]+)"\]/);
      if (match) element.setAttribute(match[1], match[2]);
      document.head.appendChild(element);
    }
    element.setAttribute(attribute, value);
  };

  setMeta('meta[name="description"]', "content", description);
  setMeta('meta[name="keywords"]', "content", Array.isArray(keywords) ? keywords.join(", ") : keywords);
  setMeta('meta[property="og:title"]', "content", title);
  setMeta('meta[property="og:description"]', "content", description);
  setMeta('meta[property="og:url"]', "content", canonical);
  setMeta('meta[property="og:image"]', "content", image);
  setMeta('meta[name="twitter:title"]', "content", title);
  setMeta('meta[name="twitter:description"]', "content", description);
  setMeta('meta[name="twitter:image"]', "content", image);

  if (canonical) {
    let link = document.head.querySelector('link[rel="canonical"]');
    if (!link) {
      link = document.createElement("link");
      link.rel = "canonical";
      document.head.appendChild(link);
    }
    link.href = canonical;
  }
}

export function formatFileSize(bytes) {
  if (!Number.isFinite(Number(bytes)) || Number(bytes) <= 0) return "نامشخص";
  const size = Number(bytes);
  if (size >= 1024 * 1024) return (size / (1024 * 1024)).toFixed(2) + " مگابایت";
  return (size / 1024).toFixed(0) + " کیلوبایت";
}
