import { useState } from "react";
import {
  Copy,
  Check,
  Globe,
  Server,
  Gauge,
  Activity,
  Radio,
  Play,
  RotateCcw,
  ShieldCheck,
  Clock3,
} from "lucide-react";
import "./DNS.css";

const dnsServers = [
  {
    id: "vanilla",
    name: "Vanilla",
    description: "دو آدرس DNS برای مقایسه پاسخ‌گویی سرور در مسیر شبکه Cloudflare.",
    endpoints: [
      { id: "vanilla-primary", label: "Primary", address: "194.146.68.68" },
      { id: "vanilla-secondary", label: "Secondary", address: "194.146.68.66" },
    ],
  },
  {
    id: "uae",
    name: "UAE",
    description: "دو آدرس DNS با آزمون جداگانه برای مشاهده زمان پاسخ و نوسان.",
    endpoints: [
      { id: "uae-primary", label: "Primary", address: "2.10.148.72" },
      { id: "uae-secondary", label: "Secondary", address: "2.50.155.186" },
    ],
  },
];

export default function DNS() {
  const [copied, setCopied] = useState("");
  const [testing, setTesting] = useState("");
  const [results, setResults] = useState({});

  async function copyDNS(value, id) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(id);
      window.setTimeout(() => setCopied(""), 1700);
    } catch (error) {
      console.error("DNS copy error:", error);
      setResults((current) => ({
        ...current,
        [id]: { error: "کپی خودکار در این مرورگر در دسترس نیست." },
      }));
    }
  }

  async function runDnsTest(endpoint) {
    if (testing) return;
    setTesting(endpoint.id);
    setResults((current) => ({ ...current, [endpoint.id]: { loading: true } }));

    try {
      const response = await fetch("/api/dns-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ serverId: endpoint.id }),
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.ok) {
        throw new Error(payload?.error || `آزمون DNS انجام نشد (${response.status}).`);
      }

      setResults((current) => ({ ...current, [endpoint.id]: payload }));
    } catch (error) {
      console.error("DNS test error:", error);
      setResults((current) => ({
        ...current,
        [endpoint.id]: {
          error: error?.message?.includes("Failed to fetch")
            ? "سرویس تست هنوز روی Worker منتشر نشده است."
            : error?.message || "اتصال به سرویس تست برقرار نشد.",
        },
      }));
    } finally {
      setTesting("");
    }
  }

  return (
    <main className="dns-page" dir="rtl">
      <div className="dns-background" aria-hidden="true" />
      <div className="dns-hero">
        <div className="dns-hero-icon"><Globe size={32} /></div>
        <span className="dns-label">RTX GAME / NETWORK LAB</span>
        <h1>آزمایشگاه اتصال</h1>
        <p>هر آدرس DNS را جداگانه آزمایش کن و زمان پاسخ، نوسان و پایداری پاسخ DNS را ببین.</p>
      </div>

      <section className="dns-test-intro" aria-label="توضیح تست DNS">
        <div className="dns-test-intro-icon"><Activity size={21} /></div>
        <div>
          <span>DNS TCP PROBE / 5 SAMPLES</span>
          <strong>آزمون مستقل هر آدرس</strong>
          <p>برای هر IP پنج درخواست DNS روی TCP/53 ارسال می‌شود. میانگین زمان پاسخ و نوسان بین نمونه‌ها محاسبه می‌شود.</p>
        </div>
        <div className="dns-probe-chip"><ShieldCheck size={14} /> سرورهای مجاز</div>
      </section>

      <section className="dns-list" aria-label="سرورهای DNS پیشنهادی">
        {dnsServers.map((dns) => (
          <article className="dns-card" key={dns.id}>
            <div className="dns-card-header">
              <div className="dns-card-icon"><Server size={21} /></div>
              <div>
                <span>RTX GAME / DNS PROFILE</span>
                <h2>{dns.name}</h2>
              </div>
            </div>
            <p className="dns-description">{dns.description}</p>

            <div className="dns-values">
              {dns.endpoints.map((endpoint) => {
                const result = results[endpoint.id];
                const busy = testing === endpoint.id;
                return (
                  <div className="dns-endpoint" key={endpoint.id}>
                    <div className="dns-endpoint-top">
                      <div>
                        <span className="dns-endpoint-label">{endpoint.label}</span>
                        <code>{endpoint.address}</code>
                      </div>
                      <div className="dns-endpoint-actions">
                        <button
                          type="button"
                          className="dns-copy-button"
                          onClick={() => copyDNS(endpoint.address, `${endpoint.id}-copy`)}
                          aria-label={`کپی ${endpoint.address}`}
                          title={copied === `${endpoint.id}-copy` ? "کپی شد" : "کپی آدرس"}
                        >
                          {copied === `${endpoint.id}-copy` ? <Check size={15} /> : <Copy size={15} />}
                        </button>
                        <button
                          type="button"
                          className="dns-probe-button"
                          onClick={() => runDnsTest(endpoint)}
                          disabled={Boolean(testing)}
                        >
                          {busy ? <><RotateCcw size={14} className="dns-spin" /> تست...</> : <><Play size={13} /> تست اتصال</>}
                        </button>
                      </div>
                    </div>

                    {result?.loading && <div className="dns-result-loading"><span /> در حال ارسال درخواست‌های DNS...</div>}
                    {result?.error && <div className="dns-result-error" role="alert">{result.error}</div>}
                    {result?.ok && (
                      <div className="dns-result-grid" role="status" aria-live="polite">
                        <Metric icon={<Gauge size={15} />} label="میانگین DNS RTT" value={`${result.averageMs} ms`} />
                        <Metric icon={<Activity size={15} />} label="Jitter میانگین" value={`${result.jitterMs} ms`} />
                        <Metric icon={<Radio size={15} />} label="موفقیت نمونه‌ها" value={`${result.successCount}/${result.attempts}`} />
                        <div className="dns-result-foot"><Clock3 size={12} /> از Edge کلادفلر · DNS روی TCP · {endpoint.address}</div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </article>
        ))}
      </section>

      <section className="dns-note">
        <ShieldCheck size={18} />
        <div>
          <strong>درباره دقت اندازه‌گیری</strong>
          <p>این تست، زمان رفت‌وبرگشت پرس‌وجوی DNS روی TCP را از نزدیک‌ترین Edge کلادفلر تا resolver اندازه می‌گیرد؛ پینگ ICMP نیست و مسیر دقیق اینترنت دستگاه یا DNS انتخاب‌شده در ویندوز را اندازه‌گیری نمی‌کند. Jitter نیز میانگین اختلاف زمان نمونه‌های متوالی است.</p>
        </div>
      </section>
    </main>
  );
}

function Metric({ icon, label, value }) {
  return (
    <div className="dns-metric">
      <span className="dns-metric-icon">{icon}</span>
      <span className="dns-metric-label">{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
