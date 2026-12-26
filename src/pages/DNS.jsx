import { useCallback, useEffect, useState } from "react";
import {
  Activity, Check, Copy, Gauge, Globe2, RefreshCw, RotateCcw,
  Server, Signal, Wifi, WifiOff, Zap,
} from "lucide-react";
import "./DNS.css";

const dnsServers = [
  {
    id: "vanilla",
    name: "VANILLA DNS",
    title: "Vanilla",
    tone: "violet",
    endpoints: [
      { id: "vanilla-primary", label: "PRIMARY", address: "194.146.68.68" },
      { id: "vanilla-secondary", label: "SECONDARY", address: "194.146.68.66" },
    ],
  },
  {
    id: "de",
    name: "DNS DE",
    title: "DNS DE",
    tone: "gold",
    endpoints: [
      { id: "de-primary", label: "DNS DE", address: "86.54.11.100" },
    ],
  },
];

async function measureSiteConnection() {
  if (!navigator.onLine) throw new Error("اینترنت دستگاه وصل نیست.");
  const samples = [];

  for (let index = 0; index < 3; index += 1) {
    const startedAt = performance.now();
    const response = await fetch("/favicon.svg?connection-check=" + Date.now() + "-" + index, {
      method: "GET",
      cache: "no-store",
      credentials: "same-origin",
    });
    if (!response.ok) throw new Error("پاسخی از سایت دریافت نشد.");
    samples.push(Number((performance.now() - startedAt).toFixed(1)));
  }

  const average = samples.reduce((sum, value) => sum + value, 0) / samples.length;
  return {
    averageMs: Number(average.toFixed(1)),
    samples,
    checkedAt: new Date().toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" }),
  };
}

export default function DNS() {
  const [copied, setCopied] = useState("");
  const [copyToast, setCopyToast] = useState("");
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
        error: error instanceof Error ? error.message : "اتصال برقرار نشد.",
      });
    } finally {
      setConnectionBusy(false);
    }
  }, []);

  useEffect(() => {
    const handleOnline = () => { void checkInternet(); };
    const handleOffline = () => setConnection({ status: "offline", error: "اینترنت دستگاه وصل نیست." });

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
      setCopyToast("آدرس " + value + " کپی شد");
      window.setTimeout(() => {
        setCopied("");
        setCopyToast("");
      }, 1700);
    } catch (error) {
      console.error("DNS copy error:", error);
      setCopyToast("کپی خودکار در این مرورگر در دسترس نیست");
      window.setTimeout(() => setCopyToast(""), 2200);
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
        throw new Error(payload?.error || "تست این سرور انجام نشد.");
      }

      setResults((current) => ({ ...current, [endpoint.id]: payload }));
    } catch (error) {
      console.error("DNS test error:", error);
      setResults((current) => ({
        ...current,
        [endpoint.id]: {
          error: error?.message?.includes("Failed to fetch")
            ? "سرویس تست هنوز در دسترس نیست."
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
      <header className="dns-hero">
        <div className="dns-hero-icon"><Globe2 size={28} /></div>
        <span className="dns-label">RTX GAME / NETWORK LAB</span>
        <h1>DNS CONTROL</h1>
        <div className="dns-hero-line"><i /><span>اتصال، پاسخ، پایداری</span><i /></div>
      </header>

      <section className={"dns-status-strip status-" + connection.status} aria-live="polite">
        <div className="dns-status-light">
          {connection.status === "offline" ? <WifiOff size={17} /> : <Wifi size={17} />}
        </div>
        <div className="dns-status-copy">
          <span>اتصال به RTX GAME</span>
          <strong>
            {connection.status === "online" ? "متصل" : connection.status === "offline" ? "آفلاین" : connection.status === "unstable" ? "ناپایدار" : "در حال بررسی"}
          </strong>
        </div>
        <div className="dns-status-rtt">
          <small>SITE RTT</small>
          <b>{connection.averageMs != null ? connection.averageMs + " ms" : "—"}</b>
        </div>
        <button type="button" className="dns-status-refresh" onClick={checkInternet} disabled={connectionBusy}>
          <RefreshCw size={14} className={connectionBusy ? "dns-spin" : ""} />
        </button>
      </section>

      <section className="dns-section-heading">
        <div>
          <span>AVAILABLE RESOLVERS</span>
          <h2>سرور DNS رو انتخاب کن</h2>
        </div>
        <div className="dns-heading-chip"><Signal size={14} /> LIVE PROBE</div>
      </section>

      <section className="dns-servers-grid" aria-label="فهرست سرورهای DNS">
        {dnsServers.map((dns) => (
          <article className={"dns-card dns-card-" + dns.tone} key={dns.id}>
            <div className="dns-card-header">
              <div className="dns-card-icon"><Server size={21} /></div>
              <div>
                <span>RTX GAME / DNS PROFILE</span>
                <h3>{dns.title}</h3>
              </div>
              <div className="dns-card-status"><i /> READY</div>
            </div>

            <div className="dns-values">
              {dns.endpoints.map((endpoint) => {
                const result = results[endpoint.id];
                const busy = testing === endpoint.id;
                const samples = Array.isArray(result?.samplesMs) ? result.samplesMs : [];
                const maxSample = Math.max(1, ...samples);

                return (
                  <div className="dns-endpoint" key={endpoint.id}>
                    <div className="dns-endpoint-top">
                      <div className="dns-ip-info">
                        <span className="dns-endpoint-label">{endpoint.label}</span>
                        <code>{endpoint.address}</code>
                      </div>
                      <div className="dns-endpoint-actions">
                        <button
                          type="button"
                          className={"dns-copy-button" + (copied === endpoint.id ? " copied" : "")}
                          onClick={() => copyDNS(endpoint.address, endpoint.id)}
                          aria-label={"کپی " + endpoint.address}
                          title="کپی آدرس"
                        >
                          {copied === endpoint.id ? <Check size={16} /> : <Copy size={16} />}
                        </button>
                        <button
                          type="button"
                          className="dns-probe-button"
                          onClick={() => runDnsTest(endpoint)}
                          disabled={Boolean(testing)}
                        >
                          {busy ? <><RotateCcw size={14} className="dns-spin" /> تست...</> : <><Zap size={14} /> تست پینگ DNS</>}
                        </button>
                      </div>
                    </div>

                    {result?.loading && (
                      <div className="dns-result-loading"><span /><b>در حال سنجش پاسخ سرور...</b></div>
                    )}
                    {result?.error && <div className="dns-result-error" role="alert">{result.error}</div>}

                    {result?.ok && (
                      <div className="dns-result-visual" role="status" aria-live="polite">
                        <div className="dns-result-main">
                          <div className="dns-latency-ring">
                            <span>{Math.round(result.averageMs)}</span>
                            <small>ms</small>
                          </div>
                          <div className="dns-result-title">
                            <b>DNS RTT</b>
                            <span>میانگین زمان پاسخ</span>
                            <em>{result.successCount}/{result.attempts} موفق</em>
                          </div>
                        </div>
                        <div className="dns-result-stats">
                          <div><span>JITTER</span><b>{Number(result.jitterMs).toFixed(1)} ms</b></div>
                          <div><span>MIN</span><b>{Number(result.minMs ?? Math.min(...samples)).toFixed(1)} ms</b></div>
                          <div><span>MAX</span><b>{Number(result.maxMs ?? Math.max(...samples)).toFixed(1)} ms</b></div>
                        </div>
                        <div className="dns-sample-graph" aria-label="نمودار نمونه‌های تست DNS">
                          {samples.map((sample, index) => (
                            <span
                              key={index}
                              title={"نمونه " + (index + 1) + ": " + sample + " ms"}
                              style={{ height: Math.max(9, Math.round((sample / maxSample) * 38)) + "px" }}
                            />
                          ))}
                        </div>
                        <div className="dns-result-foot"><Activity size={12} /> EDGE PROBE · TCP/53</div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </article>
        ))}
      </section>

      {copyToast && (
        <div className="dns-copy-toast" role="status" aria-live="polite">
          <span><Check size={15} /></span>{copyToast}
        </div>
      )}
    </main>
  );
}
