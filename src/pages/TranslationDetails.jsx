import { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import {
  ArrowLeft, ArrowUpRight, Check, ChevronLeft, Download,
  FileArchive, FileCheck2, HardDrive, LoaderCircle,
  Monitor, ShieldAlert, Sparkles, X,
} from "lucide-react";
import FarsiMark from "../components/FarsiMark";
import { fetchTranslations, formatFileSize, updatePageSeo } from "../services/translations";
import "./TranslationDetails.css";

const SITE = "https://rtx-game.rtx-game.workers.dev";

export default function TranslationDetails() {
  const { slug } = useParams();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloadEffect, setDownloadEffect] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetchTranslations(controller.signal)
      .then(setItems)
      .catch((err) => {
        if (err.name !== "AbortError") setError(err.message || "اطلاعات فارسی‌ساز دریافت نشد.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  const item = items.find((entry) => entry.slug === slug);

  useEffect(() => {
    if (!item) return;
    updatePageSeo({
      title: item.seoTitle || item.displayTitle + " | RTX GAME MIX",
      description: item.seoDescription || item.description,
      canonical: SITE + "/farsisaz-ha/" + item.slug,
      image: item.image ? new URL(item.image, SITE).href : SITE + "/logo.png",
    });
  }, [item]);

  function handleDownload() {
    if (!item?.downloadUrl) return;
    setDownloadEffect(true);
    const anchor = document.createElement("a");
    anchor.href = item.downloadUrl;
    anchor.download = item.fileName || "";
    anchor.rel = "noopener";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => setDownloadEffect(false), 1250);
  }

  if (loading) {
    return <main className="translation-detail-page" dir="rtl"><div className="translation-detail-loading"><LoaderCircle size={30} /> داریم اطلاعات فارسی‌ساز رو می‌گیریم...</div></main>;
  }
  if (error) {
    return <main className="translation-detail-page" dir="rtl"><div className="translation-detail-loading">{error}<Link to="/farsisaz-ha">بازگشت به مخزن</Link></div></main>;
  }
  if (!item) return <Navigate to="/farsisaz-ha" replace />;

  return (
    <main className="translation-detail-page" dir="rtl">
      <div className="translation-detail-atmosphere" aria-hidden="true" />
      <nav className="translation-breadcrumb" aria-label="مسیر صفحه">
        <Link to="/">خانه</Link><ChevronLeft size={13} /><Link to="/farsisaz-ha">فارسی‌سازها</Link><ChevronLeft size={13} /><span>{item.gameTitle}</span>
      </nav>

      <section className="translation-detail-hero">
        <div className="translation-detail-cover">
          <img src={item.image} alt={"تصویر فارسی‌ساز " + item.gameTitle + " - " + item.localizedTitle} />
          <span className="translation-cover-tag"><Sparkles size={13} /> MiXO6 TRANSLATION</span>
        </div>
        <div className="translation-detail-intro">
          <span className="translation-detail-kicker">RTX GAME MIX / PERSIAN PATCH 001</span>
          <h1>فارسی‌ساز <em>{item.gameTitle}</em></h1>
          <h2>{item.localizedTitle}</h2>
          <p>{item.description}</p>
          <div className="translation-detail-tags">
            <span><FarsiMark size={14} color="#e2b574" /> زبان: {item.language}</span>
            <span><Monitor size={14} /> {item.platform}</span>
            <span>نسخه {item.version}</span>
          </div>
          {item.securityNotice && (
            <aside className="translation-security-note" role="note">
              <ShieldAlert size={19} />
              <div>
                <strong>نکته امنیتی قبل از اجرا</strong>
                <p>{item.securityNotice}</p>
              </div>
            </aside>
          )}
          <button type="button" className={"translation-download-button" + (item.downloadUrl ? "" : " is-pending")} onClick={handleDownload} disabled={!item.downloadUrl}>
            <Download size={18} />
            <span>{item.downloadUrl ? "دانلود فارسی‌ساز" : "فایل دانلود هنوز به سایت منتقل نشده"}</span>
            <ArrowUpRight size={17} />
          </button>
          <div className="translation-detail-byline">منتشرشده توسط <strong>{item.author || "MiXO6"}</strong> در مخزن RTX GAME</div>
        </div>
      </section>

      <section className="translation-detail-content">
        <div className="translation-info-panel">
          <div className="translation-panel-heading"><FileCheck2 size={18} /><h2>مشخصات فایل</h2></div>
          <div className="translation-info-row"><span>نام فایل</span><strong dir="ltr">{item.fileName}</strong></div>
          <div className="translation-info-row"><span>حجم فایل</span><strong>{formatFileSize(item.fileSizeBytes)}</strong></div>
          <div className="translation-info-row"><span>نسخه</span><strong>{item.version}</strong></div>
          <div className="translation-info-row"><span>سیستم‌عامل</span><strong>{item.platform}</strong></div>
          <div className="translation-info-row"><span>سازنده</span><strong>{item.author || "MiXO6"}</strong></div>
          <div className="translation-hash"><span>SHA-256</span><code>{item.sha256}</code></div>
        </div>

        <article className="translation-install-panel">
          <div className="translation-panel-heading"><FileArchive size={18} /><h2>راهنمای نصب</h2></div>
          <ol>
            <li><span>۱</span><div><strong>فایل فشرده را دریافت کن</strong><p>بسته فارسی‌ساز را از دکمه دانلود همین صفحه دریافت کن.</p></div></li>
            <li><span>۲</span><div><strong>محتویات ZIP را استخراج کن</strong><p>فایل فشرده را در یک پوشه جداگانه Extract کن.</p></div></li>
            <li><span>۳</span><div><strong>فایل نصب را اجرا کن</strong><p>فایل Setup را اجرا کن و مراحل نمایش‌داده‌شده در نصب‌کننده را دنبال کن.</p></div></li>
          </ol>
          <div className="translation-install-foot"><HardDrive size={16} /> قبل از نصب، بازی را ببند و مسیر نصب را با دقت انتخاب کن.</div>
        </article>
      </section>

      <div className="translation-back-row"><Link to="/farsisaz-ha"><ArrowLeft size={17} /> بازگشت به مخزن فارسی‌سازها</Link></div>

      {downloadEffect && (
        <div className="translation-download-overlay" role="status" aria-live="polite">
          <div className="translation-download-rings"><i /><i /><i /><span><Download size={34} /></span></div>
          <strong>دروازه دانلود باز شد</strong>
          <p>{item.gameTitle} · MiXO6 Persian Patch</p>
          <div className="translation-download-progress"><i /></div>
          <button type="button" onClick={() => setDownloadEffect(false)} aria-label="بستن افکت"><X size={18} /></button>
        </div>
      )}
    </main>
  );
}
