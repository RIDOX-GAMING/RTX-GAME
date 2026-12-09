import { useState } from "react";
import {
  Copy,
  Check,
  Download,
  LockKeyhole,
  Timer,
  ShieldCheck,
  LoaderCircle,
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

export default function Configs() {
  const [config, setConfig] = useState("");
  const [claimedAt, setClaimedAt] = useState("");
  const [nextClaimAt, setNextClaimAt] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  const [message, setMessage] =
    useState("");

  const [copied, setCopied] =
    useState(false);
  const [sharedCopied, setSharedCopied] = useState("");
  const [sharedCopyError, setSharedCopyError] = useState("");

  async function claimConfig() {
    if (loading) return;

    setLoading(true);
    setMessage("");
    setCopied(false);

    try {
      const {
        data,
        error,
      } = await supabase.rpc(
        "claim_weekly_config"
      );

      if (error) {
        throw error;
      }

      const result =
        Array.isArray(data)
          ? data[0]
          : data;

      if (!result) {
        throw new Error(
          "پاسخ نامعتبر از سرور."
        );
      }

      if (!result.allowed) {
        setConfig("");

        if (result.claimed_at) {
          setClaimedAt(
            result.claimed_at
          );
        }

        if (result.next_claim_at) {
          setNextClaimAt(
            result.next_claim_at
          );
        }

        setMessage(
          "این هفته قبلاً کانفیگ خودت را دریافت کرده‌ای."
        );

        return;
      }

      setConfig(result.config || "");

      setClaimedAt(
        result.claimed_at || ""
      );

      setNextClaimAt(
        result.next_claim_at || ""
      );

      setMessage(
        "کانفیگ این هفته با موفقیت فعال شد."
      );
    } catch (error) {
      console.error(
        "Weekly config error:",
        error
      );

      setMessage(
        "دریافت کانفیگ انجام نشد. دوباره تلاش کن."
      );
    } finally {
      setLoading(false);
    }
  }

  async function copyConfig() {
    if (!config) return;

    try {
      await navigator.clipboard.writeText(
        config
      );

      setCopied(true);

      setTimeout(() => {
        setCopied(false);
      }, 1800);
    } catch (error) {
      console.error(
        "Config copy error:",
        error
      );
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
      setSharedCopyError("کپی خودکار در این مرورگر در دسترس نیست؛ صفحه را با HTTPS باز کن.");
    }
  }

  async function copyAllSharedProfiles() {
    await copySharedProfile(sharedProfiles.map((profile) => profile.value).join("\\n"), "all");
  }

  function formatDate(value) {
    if (!value) return "";

    return new Date(value).toLocaleString(
      "fa-IR",
      {
        dateStyle: "medium",
        timeStyle: "short",
      }
    );
  }

  return (
    <main
      className="configs-page"
      dir="rtl"
    >
      <div className="configs-background" />

      <section className="configs-hero">

        <div className="configs-icon">
          <ShieldCheck size={35} />
        </div>

        <span className="configs-label">
          RTX GAME / WEEKLY CONFIG
        </span>

        <h1>
          کانفیگ هفتگی
        </h1>

        <p>
          هر کاربر در هر هفته یک بار
          می‌تواند کانفیگ فعال را دریافت کند.
        </p>

      </section>

      <section className="configs-card">

        <div className="configs-top">

          <div>
            <span>
              CURRENT RELEASE
            </span>

            <h2>
              RTX GAME Config
            </h2>
          </div>

          <div className="configs-badge">
            <LockKeyhole size={15} />
            یک بار در هفته
          </div>

        </div>

        <div className="configs-info-grid">

          <div className="configs-info">
            <Timer size={17} />

            <div>
              <strong>
                محدودیت دریافت
              </strong>

              <span>
                هر کاربر هفته‌ای یک دریافت
              </span>
            </div>
          </div>

          <div className="configs-info">
            <Download size={17} />

            <div>
              <strong>
                نوع
              </strong>

              <span>
                VLESS / Reality
              </span>
            </div>
          </div>

        </div>

        <button
          type="button"
          className="configs-claim"
          onClick={claimConfig}
          disabled={loading}
        >
          {loading ? (
            <>
              <LoaderCircle className="configs-spin" />
              در حال بررسی...
            </>
          ) : (
            <>
              <Download size={18} />
              دریافت کانفیگ این هفته
            </>
          )}
        </button>

        {message && (
          <div
            className={`configs-message ${
              config
                ? "success"
                : "warning"
            }`}
          >
            {message}
          </div>
        )}

        {config && (
          <div className="config-result">

            <div className="config-result-head">
              <div>
                <span>
                  YOUR WEEKLY CONFIG
                </span>

                <h3>
                  کانفیگ فعال
                </h3>
              </div>

              <button
                type="button"
                onClick={copyConfig}
              >
                {copied ? (
                  <>
                    <Check size={16} />
                    کپی شد
                  </>
                ) : (
                  <>
                    <Copy size={16} />
                    کپی
                  </>
                )}
              </button>
            </div>

            <textarea
              value={config}
              readOnly
              spellCheck="false"
            />

            <div className="config-dates">
              {claimedAt && (
                <span>
                  دریافت:
                  {" "}
                  {formatDate(
                    claimedAt
                  )}
                </span>
              )}

              {nextClaimAt && (
                <span>
                  دریافت بعدی:
                  {" "}
                  {formatDate(
                    nextClaimAt
                  )}
                </span>
              )}
            </div>

          </div>
        )}

        {!config &&
          nextClaimAt && (
            <div className="configs-next">
              <Timer size={17} />

              دریافت بعدی شما:
              {" "}
              <strong>
                {formatDate(
                  nextClaimAt
                )}
              </strong>
            </div>
          )}

      </section>

      <section className="shared-configs-section">
        <div className="shared-configs-heading">
          <div>
            <span>RTX GAME / SHARED PROFILES</span>
            <h2>پروفایل‌های اتصال</h2>
            <p>هر پروفایل را جداگانه کپی کن یا هر دو را با یک دکمه بردار.</p>
          </div>
          <span className="shared-configs-count">02 PROFILES</span>
        </div>
        <div className="shared-configs-grid">
          {sharedProfiles.map((profile, index) => (
            <article className="shared-config-card" key={profile.id}>
              <div className="shared-config-card-top">
                <span className="shared-config-index">0{index + 1}</span>
                <span className="shared-config-protocol">TROJAN / TLS</span>
                <span className="shared-config-indicator" />
              </div>
              <h3>{profile.title}</h3>
              <div className="shared-config-preview" dir="ltr">{profile.value}</div>
              <button type="button" className="shared-config-copy" onClick={() => copySharedProfile(profile.value, profile.id)}>
                {sharedCopied === profile.id ? "کپی شد ✓" : "کپی این پروفایل"}
              </button>
            </article>
          ))}
        </div>
        <button type="button" className="copy-all-configs" onClick={copyAllSharedProfiles}>
          {sharedCopied === "all" ? "هر دو پروفایل کپی شدند ✓" : "کپی یکجای هر دو پروفایل"}
        </button>
        {sharedCopyError && <div className="configs-message warning" role="alert">{sharedCopyError}</div>}
        <p className="shared-configs-footnote">این پروفایل‌ها مستقل از دریافت هفتگی هستند.</p>
      </section>
    </main>
  );
}