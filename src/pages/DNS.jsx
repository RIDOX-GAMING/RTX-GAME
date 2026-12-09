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
  if (!navigator.onLine) throw new Error("الان دستگاه به اینترنت وصل نیست.");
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
        error: error instanceof Error ? error.message : "اتصال برقرار نشد؛ یه بار دیگه امتحان کن.",
      });
    } finally {
      setConnectionBusy(false);
    }
  }, []);

  useEffect(() => {
    const handleOnline = () => { void checkInternet(); };
    const handleOffline = () => setConnection({ status: "offline", error: "اتصال اینترنت دستگاه قطع شده." });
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
        [id]: { error: "اینجا کپی خودکار کار نمی‌کنه." },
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
            : error?.message || "به سرویس تست وصل نشدیم.",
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
        <h1>ببین اتصالت چطوره</h1>
        <p>اول ببین سایت برات باز می‌شه یا نه؛ بعد هر آدرس DNS رو جدا تست کن و زمان جوابش رو ببین.</p>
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
          <strong>{connection.status === "online" ? "سایت برات باز می‌شه" : connection.status === "offline" ? "اینترنت دستگاه وصـل نیست" : connection.status === "unstable" ? "اتصال یه کم نوسان داره" : "داریم اتصال رو بررسی می‌کنیم"}</strong>
          <p>{connection.status === "online" ? "چهار درخواست کوتاه به خود RTX GAME جواب دادن." : connection.error || "داریم دسترسی به سایت رو چک می‌کنیم..."}</p>
          {connection.checkedAt && <small>آخرین بررسی: {connection.checkedAt}</small>}
        </div>
        <div className="connection-metrics">
          <div className="connection-metric"><span>میانگین پاسخ</span><strong>{connection.averageMs != null ? `${connection.averageMs} ms` : "—"}</strong></div>
          <div className="connection-metric"><span>نوسان تقریبی</span><strong>{connection.jitterMs != null ? `${connection.jitterMs} ms` : "—"}</strong></div>
          <div className="connection-metric"><span>نمونه موفق</span><strong>{connection.samples ? `${connection.samples.length}/4` : "—"}</strong></div>
        </div>
        <button type="button" className="connection-refresh" onClick={checkInternet} disabled={connectionBusy}>
          <RefreshCw size={15} className={connectionBusy ? "dns-spin" : ""} />
          {connectionBusy ? "داریم تست می‌کنیم" : "دوباره تست کن"}
        </button>
      </section>

      <section className="dns-test-intro" aria-label="توضیح تست DNS">
        <div className="dns-test-intro-icon"><Activity size={21} /></div>
        <div>
          <span>DNS TCP PROBE / 5 SAMPLES</span>
          <strong>تست جداگانه‌ی هر آدرس</strong>
          <p>برای هر IP پنج درخواست DNS از طریق TCP/53 می‌فرستیم و میانگین زمان جواب و نوسانش رو حساب می‌کنیم.</p>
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
          <strong>این عددها دقیقاً چی رو نشون می‌دن؟</strong>
          <p>تست اول فقط چهار درخواست به خود سایت RTX GAME می‌فرسته؛ پس قرار نیست کیفیت کل اینترنتت رو مشخص کنه. تست DNS هم زمان رفت‌وبرگشت درخواست TCP از Edge کلادفلر تا DNS resolver رو می‌سنجه، نه پینگ دستگاهت یا DNS تنظیم‌شده‌ی ویندوز. Jitter هم میانگین اختلاف زمان جواب‌های پشت‌سرهمه.</p>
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
