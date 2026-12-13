import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft, ArrowUpLeft, BookOpen, Download, FileArchive,
  Search, ShieldCheck, Sparkles, X,
} from "lucide-react";
import FarsiMark from "../components/FarsiMark";
import TranslationMark from "../components/TranslationMark";
import { fetchTranslations, updatePageSeo } from "../services/translations";
import "./Translations.css";

const SITE = "https://rtx-game.rtx-game.workers.dev";
const FILTERS = ["همه فارسی‌سازها", "منتشر شده", "جدیدترین"];

export default function Translations() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState(FILTERS[0]);

  useEffect(() => {
    updatePageSeo({
      title: "دانلود فارسی‌ساز بازی‌های PC؛ مخزن RTX GAME و MiXO6",
      description: "آرشیو فارسی‌ساز بازی‌های کامپیوتر در RTX GAME؛ جست‌وجوی عنوان بازی و فارسی، مشاهده نسخه سازگار، کاور، مشخصات ZIP، هش SHA-256 و راهنمای نصب هر بسته.",
      canonical: SITE + "/farsisaz-ha",
      image: items[0]?.image || SITE + "/logo.png",
    });
  }, [items]);

  useEffect(() => {
    const controller = new AbortController();
    fetchTranslations(controller.signal)
      .then(setItems)
      .catch((err) => {
        if (err.name !== "AbortError") setError(err.message || "مخزن لود نشد.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  const filtered = useMemo(() => {
    const searchText = query.trim().toLocaleLowerCase();
    let result = [...items];
    if (filter === "منتشر شده") {
      result = result.filter((item) => item.status === "available");
    } else if (filter === "جدیدترین") {
      result.sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")));
    }
    if (searchText) {
      result = result.filter((item) => {
        const searchable = [
          item.gameTitle, item.localizedTitle, item.displayTitle,
          item.shortDescription, item.description, ...(item.keywords || []),
        ].join(" ").toLocaleLowerCase();
        return searchable.includes(searchText);
      });
    }
    return result;
  }, [items, query, filter]);

  const featured = items[0];

  return (
    <main className="translations-page" dir="rtl">
      <div className="translations-atmosphere" aria-hidden="true" />
      <section className="translations-hero">
        <div className="translations-hero-copy">
          <div className="translations-eyebrow"><span /> RTX GAME / LOCALIZATION ARCHIVE</div>
          <h1>بازی رو <em>فارسی</em> تجربه کن.</h1>
          <p>
            مخزن فارسی‌سازهای MiXO6 در RTX GAME MIX؛ هر ترجمه با صفحه اختصاصی،
            تصویر، مشخصات نسخه و فایل دریافت خودش.
          </p>
          <div className="translations-hero-stats">
            <div><strong>{items.length.toLocaleString("fa-IR")}</strong><span>فارسی‌ساز ثبت‌شده</span></div>
            <i />
            <div><strong>PC</strong><span>تمرکز روی بازی‌های کامپیوتر</span></div>
            <i />
            <div><strong>FA</strong><span>ترجمه فارسی</span></div>
          </div>
        </div>
        <div className="translations-hero-art" aria-hidden="true">
          <div className="translation-orbit orbit-a" />
          <div className="translation-orbit orbit-b" />
          <div className="translation-orbit-core"><TranslationMark size={112} /></div>
          <span className="translation-orbit-label">LOCALIZE / PLAY</span>
        </div>
      </section>

      {featured && (
        <section className="translation-featured">
          <div className="translation-featured-image">
            <img src={featured.image} alt={"تصویر فارسی‌ساز " + featured.gameTitle + " - " + featured.localizedTitle} />
            <span className="translation-featured-tag"><Sparkles size={13} /> اولین انتشار MiXO6</span>
          </div>
          <div className="translation-featured-copy">
            <span className="translation-overline">FEATURED TRANSLATION / 001</span>
            <h2>{featured.gameTitle}<small>{featured.localizedTitle}</small></h2>
            <p>{featured.shortDescription}</p>
            <div className="translation-pills">
              <span><FarsiMark size={13} /> {featured.language}</span>
              <span>{featured.platform}</span>
              <span>نسخه {featured.version}</span>
            </div>
            <Link className="translation-primary-link" to={"/farsisaz-ha/" + featured.slug}>
              دیدن فارسی‌ساز <ArrowLeft size={17} />
            </Link>
          </div>
          <div className="translation-featured-index">001</div>
        </section>
      )}

      <section className="translations-catalog">
        <div className="translations-section-heading">
          <div>
            <span className="translation-overline">THE ARCHIVE</span>
            <h2>مخزن فارسی‌سازها</h2>
            <p>اسم بازی یا عنوان فارسیش رو جست‌وجو کن.</p>
          </div>
          <div className="translation-result-count"><BookOpen size={16} /> {filtered.length.toLocaleString("fa-IR")} نتیجه</div>
        </div>

        <div className="translations-toolbar">
          <label className="translations-search">
            <Search size={18} />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="مثلاً Double Dealers یا کلاهبرداران..."
              aria-label="جست‌وجو در فارسی‌سازها"
            />
            {query && <button type="button" onClick={() => setQuery("")} aria-label="پاک کردن جست‌وجو"><X size={15} /></button>}
          </label>
          <div className="translations-filters" aria-label="فیلتر فارسی‌سازها">
            {FILTERS.map((item) => (
              <button key={item} type="button" className={filter === item ? "active" : ""} onClick={() => setFilter(item)}>{item}</button>
            ))}
          </div>
        </div>

        {loading && <div className="translations-state"><span className="translation-loader" /> داریم مخزن رو از GitHub می‌خونیم...</div>}
        {!loading && error && <div className="translations-state translations-state-error">{error}<button onClick={() => window.location.reload()}>تلاش دوباره</button></div>}
        {!loading && !error && filtered.length === 0 && (
          <div className="translations-state"><Search size={26} /><strong>چیزی پیدا نشد</strong><span>عبارت دیگری رو امتحان کن.</span></div>
        )}
        {!loading && !error && filtered.length > 0 && (
          <div className="translations-grid">
            {filtered.map((item, index) => (
              <Link className="translation-card" key={item.id || item.slug} to={"/farsisaz-ha/" + item.slug}>
                <div className="translation-card-image">
                  <img src={item.image} alt={"کاور فارسی‌ساز " + item.gameTitle} loading="lazy" />
                  <span className="translation-card-number">MI / {String(index + 1).padStart(2, "0")}</span>
                  <span className="translation-card-open"><ArrowUpLeft size={18} /></span>
                </div>
                <div className="translation-card-body">
                  <div className="translation-card-meta"><span>{item.platform}</span><span>{item.language}</span></div>
                  <h3>{item.gameTitle}</h3>
                  <strong className="translation-card-localized">{item.localizedTitle}</strong>
                  <p>{item.shortDescription}</p>
                  <div className="translation-card-footer"><span>مشاهده جزئیات</span><ArrowLeft size={16} /></div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="translations-source-note">
        <div className="translations-source-icon"><ShieldCheck size={20} /></div>
        <div><strong>اطلاعات از مخزن رسمی RTX GAME</strong><p>مشخصات، تصویر و فهرست فارسی‌سازها از فایل‌های نسخه‌بندی‌شده مخزن GitHub بارگذاری می‌شن؛ نیازی به ذخیره این محتوا در دیتابیس Supabase نیست.</p></div>
        <a href="https://origin-core.github.io/Farsi-Origin/" target="_blank" rel="noopener noreferrer">آرشیو Farsi-Origin <ArrowUpLeft size={14} /></a>
        <a href="https://github.com/RIDOX-GAMING/RTX-GAME/tree/main/public/translations" target="_blank" rel="noopener noreferrer">مخزن GitHub <ArrowUpLeft size={14} /></a>
      </section>
    </main>
  );
}