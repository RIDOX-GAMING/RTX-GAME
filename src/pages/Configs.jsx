import { useEffect, useState } from "react";
import {
  Copy,
  Check,
  Download,
  LockKeyhole,
  Timer,
  ShieldCheck,
  LoaderCircle,
  Sparkles,
  ArrowLeft,
  Stars,
} from "lucide-react";

import { supabase } from "../lib/supabase";
import "./Configs.css";

const sharedProfiles = [
  {
    id: "profile-one",
    title: "RTX GAME · اتصال 01",
    value: "trojan://LHW%21hKS3zAv_T6%2CiUO@172.66.44.189:2053?path=%2Ftr%2Ffw6DnVRgmT8JGRh0LUxwhJ616wqOTEHs%3Fed%3D2560&security=tls&alpn=http%2F1.1&host=90h2lq954y1qder92o.pages.dev&fp=chrome&type=ws&allowInsecure=0&sni=90H2LQ954y1qder92O.PaGEs.dev#%E2%9C%A8%EF%B8%8FRTX%20GAME%20%7C%20%40RTX_GAME_ir",
  },
  {
    id: "profile-two",
    title: "RTX GAME · اتصال 02",
    value: "trojan://LHW%21hKS3zAv_T6%2CiUO@172.66.47.67:8443?path=%2Ftr%2FBEUUqPik8yFfHBN5%3Fed%3D2560&security=tls&alpn=http%2F1.1&host=90h2lq954y1qder92o.pages.dev&fp=chrome&type=ws&allowInsecure=0&sni=90h2LQ954Y1qdEr92O.PageS.dEv#%E2%AD%95%EF%B8%8F%40RTX_GAME_ir",
  },
];

const starPositions = Array.from({ length: 54 }, (_, index) => ({
  left: \`\${54 + ((index * 29) % 48)}%\`,
  top: \`\${(index * 47) % 100}%\`,
  delay: \`\${(index % 9) * 24}ms\`,
  size: \`\${index % 5 === 0 ? 4 : index % 3 === 0 ? 3 : 2}px\`,
}));

export default function Configs() {
  const [config, setConfig] = useState("");
  const [claimedAt, setClaimedAt] = useState("");
  const [nextClaimAt, setNextClaimAt] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);
  const [sharedCopied, setSharedCopied] = useState("");
  const [sharedCopyError, setSharedCopyError] = useState("");
  const [phase, setPhase] = useState("intro");

  useEffect(() => {
    if (phase !== "entering") return undefined;
    const transitionTimer = window.setTimeout(() => setPhase("reveal"), 1120);
    return () => window.clearTimeout(transitionTimer);
  }, [phase]);

  async function claimConfig() {
    if (loading || phase === "entering") return;

    setLoading(true);
    setMessage("");
    setCopied(false);
    setSharedCopied("");
    setSharedCopyError("");

    try {
      const { data, error } = await supabase.rpc("claim_weekly_config");
      if (error) throw error;

      const result = Array.isArray(data) ? data[0] : data;
      if (!result) throw new Error("پاسخ سرور درست نبود.");

      if (!result.allowed) {
        setConfig("");
        if (result.claimed_at) setClaimedAt(result.claimed_at);
        if (result.next_claim_at) setNextClaimAt(result.next_claim_at);
        setMessage("این هفته کانفیگتو گرفتی؛ دریافت بعدی بعد از زمان مشخص‌شده باز می‌شه.");
        setPhase("locked");
        return;
      }

      setConfig(result.config || "");
      setClaimedAt(result.claimed_at || "");
      setNextClaimAt(result.next_claim_at || "");
      setMessage("دریافت این هفته برات ثبت شد.");
      setPhase("entering");
    } catch (error) {
      console.error("Weekly config error:", error);
      setMessage(error?.message || "دریافت کانفیگ انجام نشد. یه بار دیگه امتحان کن.");
      setPhase("intro");
    } finally {
      setLoading(false);
    }
  }

  async function copyConfig() {
    if (!config) return;
    try {
      await navigator.clipboard.writeText(config);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch (error) {
      console.error("Config copy error:", error);
      setMessage("کپی خودکار کار نکرد؛ متن کانفیگ رو دستی انتخاب کن.");
    }
  }

  async function copySharedProfile(value, id) {
    try {
      await navigator.clipboard.writeText(value);
      setSharedCopied(id);
      setSharedCopyError("");
      window.setTimeout(() => setSharedCopied((current) => current === id ? "" : current), 1700);
    } catch (error) {
      console.error("Shared config copy error:", error);
      setSharedCopyError("کپی خودکار توی این مرورگر در دسترس نیست؛ صفحه رو با HTTPS باز کن.");
    }
  }

  async function copyAllSharedProfiles() {
    await copySharedProfile(sharedProfiles.map((profile) => profile.value).join("\n"), "all");
  }

  function formatDate(value) {
    if (!value) return "";
    return new Date(value).toLocaleString("fa-IR", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

  return (
    <main className={\`configs-page configs-redesign phase-\${phase}\`} dir="rtl">
      <div className="configs-background" aria-hidden="true" />
      <div className="configs-nebula configs-nebula-one" aria-hidden="true" />
      <div className="configs-nebula configs-nebula-two" aria-hidden="true" />

      {phase !== "reveal" ? (
        <section className="configs-gate-screen">
          <div className="configs-gate-orbit" aria-hidden="true">
            <span className="gate-orbit-ring gate-ring-one" />
            <span className="gate-orbit-ring gate-ring-two" />
            <span className="gate-orbit-core"><ShieldCheck size={36} /></span>
            <i className="gate-orbit-star star-a" />
            <i className="gate-orbit-star star-b" />
            <i className="gate-orbit-star star-c" />
            <i className="gate-orbit-star star-d" />
          </div>

          {phase === "locked" ? (
            <div className="configs-gate-copy">
              <span className="configs-label">RTX GAME / WEEKLY DROP</span>
              <h1>این هفته سهمت رو گرفتی!</h1>
              <p>برای هر حساب، دریافت کانفیگ هفته‌ای یه باره. دفعه‌ی بعد رو هم اینجا می‌بینی:</p>
              {nextClaimAt && <div className="configs-gate-date"><Timer size={17} /> {formatDate(nextClaimAt)}</div>}
              <button type="button" className="configs-gate-button configs-gate-back" onClick={() => { setMessage(""); setPhase("intro"); }}>
                <ArrowLeft size={17} /> باشه، برگشت
              </button>
            </div>
          ) : (
            <div className="configs-gate-copy">
              <span className="configs-label">RTX GAME / WEEKLY DROP</span>
              <h1>کانفیگ رایگانت آماده‌ست؟</h1>
              <p>یه دکمه بزن تا کانفیگ این هفته رو بگیری. هر حساب، هفته‌ای فقط یه بار می‌تونه دریافتش کنه.</p>

              <button type="button" className="configs-gate-button" onClick={claimConfig} disabled={loading}>
                {loading ? (
                  <><LoaderCircle className="configs-spin" size={20} /> داریم حسابت رو بررسی می‌کنیم...</>
                ) : (
                  <><Sparkles size={20} /> دریافت کانفیگ رایگان <ArrowLeft size={18} /></>
                )}
              </button>
              <div className="configs-gate-foot"><LockKeyhole size={14} /> محدودیت هفتگی برای هر حساب کاربری</div>
              {message && <div className="configs-message warning" role="alert">{message}</div>}
            </div>
          )}
        </section>
      ) : (
        <section className="configs-reveal-screen">
          <header className="configs-reveal-heading">
            <div className="configs-reveal-emblem"><Sparkles size={23} /></div>
            <span className="configs-label">RTX GAME / YOUR WEEKLY DROP</span>
            <h1>کانفیگ‌هات آماده‌ن!</h1>
            <p>این هفته دریافتت ثبت شده؛ کانفیگ‌هات رو از همین‌جا بردار و کپی کن.</p>
            <div className="configs-reveal-status"><i /> دریافت این هفته ثبت شد</div>
          </header>

          {config && (
            <article className="configs-personal-card">
              <div className="configs-personal-head">
                <div>
                  <span>YOUR ACCOUNT CONFIG</span>
                  <h2>کانفیگ اختصاصی حسابت</h2>
                </div>
                <span className="configs-personal-badge"><ShieldCheck size={14} /> فعال</span>
              </div>
              <textarea value={config} readOnly spellCheck="false" aria-label="کانفیگ اختصاصی حساب" />
              <div className="configs-personal-actions">
                <button type="button" onClick={copyConfig}>
                  {copied ? <><Check size={16} /> کپی شد</> : <><Copy size={16} /> کپی کانفیگ</>}
                </button>
                {claimedAt && <small>دریافت: {formatDate(claimedAt)}</small>}
              </div>
            </article>
          )}

          <div className="configs-shared-heading">
            <div>
              <span>THIS WEEK · 02 CONNECTIONS</span>
              <h2>کانفیگ‌های این هفته</h2>
              <p>این دوتا هم آماده‌ان؛ هر کدوم رو خواستی جدا کپی کن.</p>
            </div>
            <span className="configs-shared-count">۲ اتصال</span>
          </div>

          <div className="configs-weekly-grid">
            {sharedProfiles.map((profile, index) => (
              <article className="configs-weekly-card" key={profile.id}>
                <div className="configs-weekly-card-top">
                  <span className="configs-weekly-number">0{index + 1}</span>
                  <span className="configs-weekly-protocol">TROJAN <i /> TLS / WS</span>
                  <span className="configs-weekly-pulse" />
                </div>
                <h3>{profile.title}</h3>
                <code className="configs-weekly-value" dir="ltr">{profile.value}</code>
                <button type="button" className="configs-weekly-copy" onClick={() => copySharedProfile(profile.value, profile.id)}>
                  {sharedCopied === profile.id ? <><Check size={16} /> کپی شد</> : <><Copy size={16} /> کپی این کانفیگ</>}
                </button>
              </article>
            ))}
          </div>

          <button type="button" className="configs-copy-all" onClick={copyAllSharedProfiles}>
            {sharedCopied === "all" ? <><Check size={17} /> هر دو تا کپی شدن</> : <><Copy size={17} /> کپی هر دو کانفیگ با هم</>}
          </button>
          {sharedCopyError && <div className="configs-message warning" role="alert">{sharedCopyError}</div>}

          <div className="configs-reveal-footer">
            <span><Timer size={15} /> دریافت بعدی: {nextClaimAt ? formatDate(nextClaimAt) : "هفته‌ی بعد"}</span>
            <span><LockKeyhole size={14} /> هر حساب، هفته‌ای یه دریافت</span>
          </div>
        </section>
      )}

      {phase === "entering" && (
        <div className="configs-star-curtain" aria-hidden="true">
          <div className="configs-star-wave" />
          {starPositions.map((star, index) => (
            <i
              key={index}
              style={{
                left: star.left,
                top: star.top,
                "--star-delay": star.delay,
                "--star-size": star.size,
              }}
            />
          ))}
        </div>
      )}
    </main>
  );
}
