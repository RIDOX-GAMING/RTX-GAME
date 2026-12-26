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
      { id: "de-primary", label: "PRIMARY", address: "86.54.11.100" },
      { id: "de-secondary", label: "SECONDARY", address: "86.54.11.200" },
    ],
  },
];

const internetTargets = [
  { id: "cloudflare", name: "CLOUDFLARE", detail: "مسیر اول", url: "https://www.cloudflare.com/cdn-cgi/trace" },
  { id: "google", name: "GOOGLE", detail: "مسیر دوم", url: "https://connectivitycheck.gstatic.com/generate_204" },
  { id: "microsoft", name: "MICROSOFT", detail: "مسیر سوم", url: "https://www.msftconnecttest.com/connecttest.txt" },
];

function getBrowserNetworkInfo() {
  const info = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  return {
    effectiveType: info?.effectiveType || "نامشخص",
    rtt: Number.isFinite(info?.rtt) && info.rtt > 0 ? Math.round(info.rtt) : null,
    downlink: Number.isFinite(info?.downlink) && info.downlink > 0 ? Number(info.downlink.toFixed(1)) : null,
  };
}

async function probeInternetTarget(target) {
  const latencySamples = [];

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 4500);
    const startedAt = performance.now();

    try {
      const response = await fetch(target.url + "?rtx-probe=" + Date.now() + "-" + attempt, {
        method: "GET",
        mode: "no-cors",
        cache: "no-store",
        credentials: "omit",
        signal: controller.signal,
      });

      if (response.type === "opaque" || response.ok || response.status === 204) {
        latencySamples.push(Number((performance.now() - startedAt).toFixed(1)));
      }
    } catch {
      // One failed sample does not erase a successful sample from the same route.
    } finally {
      window.clearTimeout(timeout);
    }
  }

  const average = latencySamples.length
    ? latencySamples.reduce((sum, value) => sum + value, 0) / latencySamples.length
    : null;
  const jitter = latencySamples.length > 1
    ? Math.abs(latencySamples[0] - latencySamples[1])
    : null;

  return {
    id: target.id,
    name: target.name,
    detail: target.detail,
    ok: latencySamples.length > 0,
    latencyMs: average == null ? null : Number(average.toFixed(1)),
    jitterMs: jitter == null ? null : Number(jitter.toFixed(1)),
    samples: latencySamples,
  };
}

function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? sorted[middle]
    : Number(((sorted[middle - 1] + sorted[middle]) / 2).toFixed(1));
}

async function measureSiteConnection() {
  const browser = getBrowserNetworkInfo();
  if (navigator.onLine === false) {
    return {
      status: "offline",
      probes: internetTargets.map((target) => ({ id: target.id, name: target.name, detail: target.detail, ok: false, latencyMs: null })),
      reachable: 0,
      total: internetTargets.length,
      browser,
      averageMs: null,
      jitterMs: null,
      checkedAt: new Date().toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" }),
    };
  }

  const probes = await Promise.all(internetTargets.map(probeInternetTarget));
  const successful = probes.filter((probe) => probe.ok);
  const latencies = successful.map((probe) => probe.latencyMs);
  const average = latencies.length
    ? latencies.reduce((sum, value) => sum + value, 0) / latencies.length
    : null;
  const routeJitters = successful.map((probe) => probe.jitterMs).filter((value) => Number.isFinite(value));

  return {
    status: successful.length === 3 ? "online" : successful.length === 2 ? "limited" : successful.length === 1 ? "partial" : "unreachable",
    probes,
    reachable: successful.length,
    total: internetTargets.length,
    browser,
    averageMs: average == null ? null : Number(average.toFixed(1)),
    jitterMs: routeJitters.length ? Number(median(routeJitters).toFixed(1)) : null,
    checkedAt: new Date().toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" }),
  };
}


function getResultTone(result) {
  if (result?.error) return "bad";
  if (result?.loading) return "testing";
  const latency = Number(result?.averageMs);
  if (!Number.isFinite(latency)) return "unknown";
  if (latency <= 50) return "good";
  if (latency <= 120) return "medium";
  return "slow";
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
        status: navigator.onLine === false ? "offline" : "unreachable",
        error: error instanceof Error ? error.message : "اتصال برقرار نشد.",
      });
    } finally {
      setConnectionBusy(false);
    }
  }, []);

  useEffect(() => {
    const handleOnline = () => { void checkInternet(); };
    const handleOffline = () => setConnection({
      status: "offline",
      probes: internetTargets.map((target) => ({ id: target.id, name: target.name, detail: target.detail, ok: false, latencyMs: null })),
      reachable: 0,
      total: internetTargets.length,
      browser: getBrowserNetworkInfo(),
    });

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
        <div className="dns-status-radar" aria-hidden="true">
          <span className="dns-status-radar-ring" />
          <span className="dns-status-radar-ring second" />
          <span className="dns-status-radar-core">{connection.status === "offline" || connection.status === "unreachable" ? <WifiOff size={23} /> : <Wifi size={23} />}</span>
        </div>
        <div className="dns-status-copy">
          <span>DEVICE INTERNET CHECK</span>
          <strong>
            {connection.status === "online" ? "اتصال برقرار است" : connection.status === "limited" ? "اتصال برقرار؛ یک مسیر در دسترس نیست" : connection.status === "partial" ? "اتصال محدود" : connection.status === "offline" ? "دستگاه آفلاین است" : connection.status === "unreachable" ? "مسیرهای آزمایش‌شده پاسخ ندادند" : "در حال بررسی اینترنت"}
          </strong>
          <small>{connection.reachable != null ? connection.reachable + " / " + (connection.total || 3) + " مسیر پاسخ دادند" : "در حال سنجش سه مقصد مستقل"}</small>
        </div>
        <div className="dns-status-rtt">
          <small>HTTP RTT</small>
          <b>{connection.averageMs != null ? Math.round(connection.averageMs) + " ms" : "—"}</b>
          <span>میانگین پاسخ</span>
        </div>
        <div className="dns-status-rtt dns-status-jitter">
          <small>JITTER</small>
          <b>{connection.jitterMs != null ? connection.jitterMs + " ms" : "—"}</b>
          <span>نوسان نمونه‌ها</span>
        </div>
        <button type="button" className="dns-status-refresh" onClick={checkInternet} disabled={connectionBusy}>
          <RefreshCw size={15} className={connectionBusy ? "dns-spin" : ""} />
        </button>
        <div className="dns-network-foot">
          <span>LINK {connection.browser?.effectiveType || "—"}</span>
          <span>{connection.browser?.downlink != null ? "EST. " + connection.browser.downlink + " Mbps" : "BROWSER ESTIMATE N/A"}</span>
          <span>{connection.checkedAt || "—"}</span>
        </div>
      </section>

      <section className="dns-target-probes" aria-label="بررسی دسترسی به مقصدهای اینترنتی">
        {(connection.probes?.length ? connection.probes : internetTargets).map((probe) => (
          <div className={"dns-target-probe" + (probe.ok ? " is-ok" : probe.pending ? " is-pending" : " is-failed")} key={probe.id}>
            <span className="dns-target-dot" />
            <div className="dns-target-copy">
              <strong>{probe.name}</strong>
              <small>{probe.pending ? "CHECKING" : probe.ok ? probe.detail : "NO RESPONSE"}</small>
            </div>
            <div className="dns-target-track"><i style={{ width: probe.ok ? Math.max(12, 100 - Math.min(90, probe.latencyMs / 8)) + "%" : probe.pending ? "42%" : "0%" }} /></div>
            <b>{probe.ok ? Math.round(probe.latencyMs) + " ms" : probe.pending ? "…" : "—"}</b>
          </div>
        ))}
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
                      <div className={"dns-result-visual dns-result-tone-" + getResultTone(result)} role="status" aria-live="polite">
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
