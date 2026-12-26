import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft, ArrowUpLeft, BookOpen, Download, FileArchive,
  Search, Send, ShieldCheck, X,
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
      description: "محل قرارگیری فارسی‌سازهای تیم‌های فارسی‌سازی RTX GAME، FARSI ORIGIN و MiX؛ مشاهده کاور، مشخصات و راهنمای هر ترجمه.",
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


  return (
    <main className="translations-page" dir="rtl">
      <div className="translations-atmosphere" aria-hidden="true" />
      <section className="translations-hero">
        <div className="translations-hero-copy">
          <div className="translations-eyebrow"><span /> RTX GAME / LOCALIZATION ARCHIVE</div>
          <h1>بازی رو <em>فارسی</em> تجربه کن.</h1>
          <p>
            محل قرارگیری فارسی‌سازهای تیم‌های فارسی‌سازی RTX GAME، FARSI ORIGIN و MiX.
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

      <section className="translations-telegram-gateway">
        <div className="translations-telegram-copy">
          <div className="telegram-request-chip"><i /> RTX GAME / PATCH REQUEST</div>
          <span className="telegram-copy-overline">YOUR GAME. YOUR LANGUAGE.</span>
          <h2>فارسی‌ساز بازیتو <em>پیدا نکردی؟</em></h2>
          <p>بیا تلگرام ببینم بازی مورد نظرت چیه، فارسی‌سازیش کنیم جیگر!</p>

          <a href="https://t.me/RTX_GAME_ir" target="_blank" rel="noopener noreferrer" className="translations-telegram-button">
            <span className="telegram-button-icon"><Send size={24} /></span>
            <span className="telegram-button-label">
              <strong>درخواست فارسی‌ساز</strong>
              <small>اسم بازی رو بفرست تا بررسیش کنیم</small>
            </span>
            <span className="telegram-button-arrow"><ArrowUpLeft size={22} /></span>
          </a>
          <div className="telegram-gateway-signature">
            <span>RTX GAME</span><i /><span>MiXO6 LOCALIZATION</span>
          </div>
        </div>

        <div className="translations-telegram-art" aria-hidden="true">
          <div className="telegram-art-grid" />
          <span className="telegram-orbit telegram-orbit-one" />
          <span className="telegram-orbit telegram-orbit-two" />
          <span className="telegram-orbit telegram-orbit-three" />
          <div className="telegram-planet">
            <span className="telegram-planet-glow" />
            <Send size={48} />
          </div>
          <div className="telegram-float-card telegram-float-card-one">
            <span>GAME REQUEST</span>
            <strong>???</strong>
            <i><b /></i>
          </div>
          <div className="telegram-float-card telegram-float-card-two">
            <span>LANGUAGE</span>
            <strong>FA <em>فارسی</em></strong>
            <i><b /></i>
          </div>
          <span className="telegram-orbit-node telegram-orbit-node-one" />
          <span className="telegram-orbit-node telegram-orbit-node-two" />
          <span className="telegram-art-index">01 / SEND YOUR GAME</span>
        </div>
      </section>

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
        <div><strong>تمام فایل‌ها تست شده و سالم هستند.</strong></div>
        <a href="https://origin-core.github.io/Farsi-Origin/" target="_blank" rel="noopener noreferrer">آرشیو Farsi-Origin <ArrowUpLeft size={14} /></a>
        <a href="https://github.com/RIDOX-GAMING/RTX-GAME/tree/main/public/translations" target="_blank" rel="noopener noreferrer">مخزن GitHub <ArrowUpLeft size={14} /></a>
      </section>
    </main>
  );
}