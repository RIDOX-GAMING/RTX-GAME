import { useState } from "react";
import { Copy, Check, Globe, Server, Gauge, Activity, Radio, Play, RotateCcw } from "lucide-react";
import "./DNS.css";

const dnsServers = [
  { id: "vanilla", name: "Vanilla", description: "DNS Vanilla برای استفاده عمومی و اتصال پایدار.", primary: "194.146.68.68", secondary: "194.146.68.66" },
  { id: "uae", name: "UAE", description: "DNS سرورهای UAE برای تست مسیرهای مختلف اتصال.", primary: "2.10.148.72", secondary: "2.50.155.186" },
];

export default function DNS() {
  const [copied, setCopied] = useState("");
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [testError, setTestError] = useState("");

  async function copyDNS(value, id) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(id);
      window.setTimeout(() => setCopied(""), 1800);
    } catch (error) {
      console.error("DNS copy error:", error);
      setTestError("کپی خودکار در دسترس نیست؛ مقدار را دستی انتخاب کن.");
    }
  }

  async function runConnectionTest() {
    if (testing) return;
    setTesting(true);
    setTestResult(null);
    setTestError("");

    const samples = [];
    for (let index = 0; index < 5; index += 1) {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 5000);
      const startedAt = performance.now();
      try {
        // Browser fetch exercises the device's current network/DNS path. It cannot
        // force a DNS server or issue ICMP ping from a normal webpage.
        await fetch(`https://www.google.com/generate_204?rtx_probe=${Date.now()}_${index}`, {
          mode: "no-cors",
          cache: "no-store",
          signal: controller.signal,
        });
        samples.push(performance.now() - startedAt);
      } catch {
        samples.push(null);
      } finally {
        window.clearTimeout(timeout);
      }
    }

    const successful = samples.filter((sample) => sample !== null);
    if (successful.length) {
      const average = successful.reduce((total, sample) => total + sample, 0) / successful.length;
      const jitter = successful.length > 1
        ? successful.slice(1).reduce((total, sample, index) => total + Math.abs(sample - successful[index]), 0) / (successful.length - 1)
        : 0;
      setTestResult({ average, jitter, successRate: Math.round((successful.length / samples.length) * 100), samples: successful.length });
    } else {
      setTestError("آزمون به مقصد نرسید. اتصال اینترنت یا دسترسی شبکه را بررسی و دوباره تلاش کن.");
    }
    setTesting(false);
  }

  return (
    <main className="dns-page" dir="rtl">
      <div className="dns-background" aria-hidden="true" />
      <section className="dns-hero">
        <div className="dns-hero-icon"><Globe size={34} /></div>
        <span className="dns-label">RTX GAME / NETWORK LAB</span>
        <h1>آزمایشگاه اتصال</h1>
        <p>آدرس‌های DNS را ببین و مسیر اینترنت فعلی دستگاهت را با چند درخواست واقعی مرورگر بررسی کن.</p>
      </section>

      <section className="dns-test-panel" aria-labelledby="dns-test-title">
        <div className="dns-test-copy">
          <span className="dns-test-label">LIVE BROWSER NETWORK CHECK</span>
          <h2 id="dns-test-title">تست کیفیت اتصال</h2>
          <p>۵ درخواست کوتاه از مرورگر ارسال می‌شود تا زمان پاسخ، نوسان تقریبی و درصد موفقیت اندازه‌گیری شود.</p>
        </div>
        <div className="dns-test-visual" aria-hidden="true"><Activity size={38} /><span /><span /><span /><span /><span /></div>
        <button type="button" className="dns-test-button" onClick={runConnectionTest} disabled={testing}>
          {testing ? <><RotateCcw className="dns-test-spin" size={18} /> در حال تست...</> : <><Play size={17} /> شروع تست</>}
        </button>
        {testResult && (
          <div className="dns-test-results" role="status" aria-live="polite">
            <Metric icon={<Gauge size={18} />} label="میانگین زمان پاسخ" value={`${Math.round(testResult.average)} ms`} />
            <Metric icon={<Activity size={18} />} label="نوسان بین درخواست‌ها" value={`~${Math.round(testResult.jitter)} ms`} />
            <Metric icon={<Radio size={18} />} label="درخواست‌های موفق" value={`${testResult.successRate}% (${testResult.samples}/5)`} />
          </div>
        )}
        {testError && <p className="dns-test-error" role="alert">{testError}</p>}
        <p className="dns-test-disclaimer">این سنجش، زمان پاسخ HTTP از شبکه و DNS فعلی دستگاه را نشان می‌دهد؛ پینگ ICMP نیست و DNS انتخابی را مستقیماً آزمایش نمی‌کند. محدودیت امنیتی مرورگر اجازهٔ دسترسی مستقیم صفحه به پینگ و تغییر DNS را نمی‌دهد.</p>
      </section>

      <section className="dns-list" aria-label="سرورهای DNS پیشنهادی">
        {dnsServers.map((dns) => (
          <article className="dns-card" key={dns.id}>
            <div className="dns-card-header"><div className="dns-card-icon"><Server size={22} /></div><div><span>RTX GAME DNS PROFILE</span><h2>{dns.name}</h2></div></div>
            <p className="dns-description">{dns.description}</p>
            <div className="dns-values">
              <DNSValue label="Primary" value={dns.primary} copied={copied === `${dns.id}-primary`} onCopy={() => copyDNS(dns.primary, `${dns.id}-primary`)} />
              <DNSValue label="Secondary" value={dns.secondary} copied={copied === `${dns.id}-secondary`} onCopy={() => copyDNS(dns.secondary, `${dns.id}-secondary`)} />
            </div>
          </article>
        ))}
      </section>

      <section className="dns-note"><Globe size={18} /><div><strong>پیشنهاد شبکه</strong><p>تغییر DNS لزوماً پینگ بازی را کم نمی‌کند. کیفیت مسیر به ISP، موقعیت مکانی، سرور مقصد و شرایط شبکه وابسته است؛ نتیجهٔ تست بالا فقط برای اتصال فعلی مرورگر است.</p></div></section>
    </main>
  );
}

function Metric({ icon, label, value }) {
  return <div className="dns-metric"><span className="dns-metric-icon">{icon}</span><span className="dns-metric-label">{label}</span><strong>{value}</strong></div>;
}

function DNSValue({ label, value, copied, onCopy }) {
  return <div className="dns-value"><span>{label}</span><div><code>{value}</code><button type="button" onClick={onCopy} title={copied ? "کپی شد" : "کپی"} aria-label={copied ? "کپی شد" : `کپی ${value}`}>{copied ? <Check size={16} /> : <Copy size={16} />}</button></div></div>;
}
