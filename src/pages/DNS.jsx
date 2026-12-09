import { useCallback, useEffect, useState } from "react";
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
  Wifi,
  WifiOff,
  RefreshCw,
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

async function measureSiteConnection() {
  if (!navigator.onLine) throw new Error("دستگاه در حال حاضر آفلاین است.");
  const samples = [];
  for (let index = 0; index < 4; index += 1) {
    const startedAt = performance.now();
    const response = await fetch(`/favicon.svg?connection-check=${Date.now()}-${index}`, {
      method: "GET", cache: "no-store", credentials: "same-origin",
    });
    if (!response.ok) throw new Error(`پاسخ سایت در دسترس نبود (${response.status}).`);
    samples.push(Number((performance.now() - startedAt).toFixed(1)));
  }
  const average = samples.reduce((sum, value) => sum + value, 0) / samples.length;
  const differences = samples.slice(1).map((value, index) => Math.abs(value - samples[index]));
  return {
    averageMs: Number(average.toFixed(1)),
    jitterMs: Number((differences.reduce((sum, value) => sum + value, 0) / differences.length).toFixed(1)),
    samples,
    checkedAt: new Date().toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" }),
  };
}

export default function DNS() {
  const [copied, setCopied] = useState("");
  const [testing, setTesting] = useState("");
  const [results, setResults] = useState({});
  const [connection, setConnection] = useState({ status: "checking" });
  const [connectionBusy, setConnectionBusy] = useState(false);

  const checkInternet = useCallback(async () => {
    setConnectionBusy(true);
    setConnection((current) => ({ ...current, status: "checking", error: "" }));
    try {
      const measured = await measureSiteConnection();
      setConnection({ ...measured, status: "online" });
    } catch (error) {
      setConnection({
        status: navigator.onLine ? "unstable" : "offline",
        error: error instanceof Error ? error.message : "ارتباط برقرار نشد.",
      });
    } finally {
      setConnectionBusy(false);
    }
  }, []);

  useEffect(() => {
    const handleOnline = () => { void checkInternet(); };
    const handleOffline = () => setConnection({ status: "offline", error: "اتصال شبکه دستگاه قطع شده است." });
    if (navigator.onLine) void checkInternet();
    else handleOffline();
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [checkInternet]);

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
            ? "سرویس تست روی Worker پاسخ نداد؛ وضعیت انتشار را بررسی کن."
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
        <p>وضعیت ارتباط با RTX GAME را ببین و هر آدرس DNS را جداگانه از مسیر Edge کلادفلر آزمایش کن.</p>
      </div>

      <section className={`connection-panel connection-${connection.status}`} aria-live="polite">
        <div className="connection-visual" aria-hidden="true">
          <span className="connection-wave wave-one" />
          <span className="connection-wave wave-two" />
          <span className="connection-core">{connection.status === "offline" ? <WifiOff size={25} /> : <Wifi size={25} />}</span>
          <span className="connection-signal signal-one" />
          <span className="connection-signal signal-two" />
          <span className="connection-signal signal-three" />
        </div>
        <div className="connection-copy">
          <span className="connection-overline"><span /> LIVE CONNECTION MONITOR</span>
          <strong>{connection.status === "online" ? "اتصال به سایت برقرار است" : connection.status === "offline" ? "دستگاه آفلاین است" : connection.status === "unstable" ? "پاسخ شبکه ناپایدار است" : "در حال بررسی ارتباط"}</strong>
          <p>{connection.status === "online" ? "چهار درخواست کوتاه به خود سایت RTX GAME پاسخ دادند." : connection.error || "در حال بررسی دسترسی به سایت..."}</p>
          {connection.checkedAt && <small>آخرین بررسی: {connection.checkedAt}</small>}
        </div>
        <div className="connection-metrics">
          <div className="connection-metric"><span>میانگین پاسخ</span><strong>{connection.averageMs != null ? `${connection.averageMs} ms` : "—"}</strong></div>
          <div className="connection-metric"><span>نوسان تقریبی</span><strong>{connection.jitterMs != null ? `${connection.jitterMs} ms` : "—"}</strong></div>
          <div className="connection-metric"><span>نمونه موفق</span><strong>{connection.samples ? `${connection.samples.length}/4` : "—"}</strong></div>
        </div>
        <button type="button" className="connection-refresh" onClick={checkInternet} disabled={connectionBusy}>
          <RefreshCw size={15} className={connectionBusy ? "dns-spin" : ""} />
          {connectionBusy ? "در حال تست" : "تست دوباره"}
        </button>
      </section>

      <section className="dns-test-intro" aria-label="توضیح تست DNS">
        <div className="dns-test-intro-icon"><Activity size={21} /></div>
        <div>
          <span>DNS TCP PROBE / 5 SAMPLES</span>
          <strong>آزمون مستقل هر آدرس</strong>
          <p>برای هر IP پنج درخواست DNS روی TCP/53 ارسال می‌شود. میانگین زمان پاسخ و نوسان بین نمونه‌ها محاسبه می‌شود.</p>
        </div>
        <div className="dns-probe-chip"><ShieldCheck size={14} /> سرورهای از پیش تعیین‌شده</div>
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
          <p>بخش وضعیت اتصال، چهار درخواست به خود سایت RTX GAME را اندازه می‌گیرد؛ این تست، کیفیت کامل همه سرویس‌های اینترنت را تضمین نمی‌کند. تست DNS زمان رفت‌وبرگشت پرس‌وجوی DNS روی TCP را از Edge کلادفلر تا resolver می‌سنجد؛ پینگ ICMP یا مسیر دقیق اینترنت دستگاه و DNS انتخاب‌شده در ویندوز نیست. Jitter میانگین اختلاف زمان نمونه‌های متوالی است.</p>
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
