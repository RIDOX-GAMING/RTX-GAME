import {
  ArrowLeft,
  ArrowUpLeft,
  Gamepad2,
  Globe,
  MessageCircle,
  Settings,
  Zap,
  Package,
  UserRound,
  Users,
  Sparkles,
  ShieldCheck,
} from "lucide-react";
import { Link } from "react-router-dom";
import "./Home.css";

const TEAMMATE_URL = "https://origin-core.github.io/MyMiXO6/";

const sections = [
  { title: "بازی‌ها", subtitle: "بازی‌های منتخب و تازه", icon: <Gamepad2 size={21} />, to: "/games", tag: "GAMES HUB", tone: "blue" },
  { title: "آزمایشگاه DNS", subtitle: "بررسی کیفیت پاسخ DNS", icon: <Globe size={21} />, to: "/dns", tag: "NETWORK LAB", tone: "cyan" },
  { title: "چت عمومی", subtitle: "گفت‌وگو با کامیونیتی", icon: <MessageCircle size={21} />, to: "/chat", tag: "COMMUNITY", tone: "red" },
  { title: "تنظیمات گیم", subtitle: "راهنما و تنظیمات بازی", icon: <Settings size={21} />, to: "/settings", tag: "GAME TUNING", tone: "violet" },
  { title: "کانفیگ هفتگی", subtitle: "دریافت کانفیگ حساب", icon: <Package size={21} />, to: "/configs", tag: "WEEKLY DROP", tone: "gold" },
  { title: "پروفایل", subtitle: "مدیریت حساب کاربری", icon: <UserRound size={21} />, to: "/profile", tag: "PLAYER ID", tone: "silver" },
];

export default function Home() {
  return (
    <main className="home-page" dir="rtl">
      <div className="home-grid" aria-hidden="true" />
      <div className="home-vignette" aria-hidden="true" />

      <section className="home-hero">
        <div className="home-hero-copy">
          <div className="home-eyebrow"><span className="home-eyebrow-line" /> RTX GAME / PLAYER NETWORK</div>
          <span className="home-kicker"><Sparkles size={14} /> یک فضای مشترک برای بازی، ابزار و ارتباط</span>
          <h1>فقط بازی نکن؛<br /><em>وارد دنیای خودت شو.</em></h1>
          <p className="home-intro">
            RTX GAME نقطه‌ی اتصال ابزارهای گیمینگ و کامیونیتی توست؛ از پیدا کردن بازی و تنظیمات بهتر تا گفت‌وگو و پیدا کردن هم‌تیمی.
          </p>

          <div className="home-actions">
            <Link to="/games" className="home-primary-action">
              <Gamepad2 size={18} /> ورود به بازی‌ها <ArrowLeft size={17} />
            </Link>
            <a href={TEAMMATE_URL} target="_blank" rel="noopener noreferrer" className="home-secondary-action">
              <Users size={18} /> پیدا کردن هم‌تیمی <ArrowUpLeft size={16} />
            </a>
          </div>

          <div className="home-proof-row">
            <div className="home-proof-item"><span className="home-proof-icon"><ShieldCheck size={16} /></span><span><strong>یک هاب، چند ابزار</strong><small>همه‌چیز در یک نقطه</small></span></div>
            <span className="home-proof-separator" />
            <div className="home-proof-item"><span className="home-proof-icon blue"><Zap size={16} /></span><span><strong>سبک و سریع</strong><small>طراحی‌شده برای دسترسی ساده</small></span></div>
          </div>
        </div>

        <div className="home-hero-stage" aria-label="نمای سه‌بعدی هسته RTX GAME">
          <div className="home-stage-halo halo-one" />
          <div className="home-stage-halo halo-two" />
          <div className="home-stage-grid" />
          <div className="home-stage-orbit orbit-a" />
          <div className="home-stage-orbit orbit-b" />
          <div className="home-stage-platform" />
          <div className="home-core-image-wrap">
            <img src="/images/rtx-core-hero.webp" alt="هسته سه‌بعدی RTX GAME" className="home-core-image" fetchPriority="high" />
          </div>
          <div className="home-stage-label label-top"><span className="label-dot" /> RTX CORE / 01 <small>VISUAL ENGINE</small></div>
          <div className="home-stage-label label-bottom"><span className="label-bars"><i /><i /><i /><i /></span><span><strong>GAMING NETWORK</strong><small>TOOLS · COMMUNITY · PLAY</small></span></div>
          <div className="home-floating-chip chip-left"><Globe size={15} /><span>NETWORK LAB</span></div>
          <div className="home-floating-chip chip-right"><Gamepad2 size={15} /><span>GAMES HUB</span></div>
        </div>
      </section>

      <section className="home-section-heading">
        <div>
          <span className="home-section-eyebrow">EXPLORE RTX</span>
          <h2>از کجا شروع می‌کنی؟</h2>
          <p>هر بخش برای یک نیاز مشخص ساخته شده؛ مستقیم واردش شو.</p>
        </div>
        <span className="home-section-index">01 <i /> 07</span>
      </section>

      <section className="home-modules" aria-label="دسترسی سریع به بخش‌های سایت">
        {sections.map((section, index) => (
          <Link to={section.to} className={`home-module-card tone-${section.tone}`} key={section.tag}>
            <span className="home-module-index">0{index + 1}</span>
            <span className="home-module-icon">{section.icon}</span>
            <span className="home-module-tag">{section.tag}</span>
            <strong>{section.title}</strong>
            <small>{section.subtitle}</small>
            <span className="home-module-arrow"><ArrowLeft size={16} /></span>
          </Link>
        ))}
        <a href={TEAMMATE_URL} target="_blank" rel="noopener noreferrer" className="home-module-card home-module-team">
          <span className="home-module-index">↗</span>
          <span className="home-module-icon"><Users size={21} /></span>
          <span className="home-module-tag">TEAMMATE FINDER</span>
          <strong>هم‌تیمی‌یاب</strong>
          <small>پیدا کردن بازیکن و ساخت تیم در سرویس مستقل</small>
          <span className="home-module-arrow"><ArrowUpLeft size={16} /></span>
        </a>
      </section>

      <section className="home-channel-panel">
        <div className="home-channel-emblem"><SendIcon /></div>
        <div className="home-channel-copy">
          <span>RTX GAME / OFFICIAL CHANNEL</span>
          <h2>از آپدیت‌ها جا نمونی.</h2>
          <p>خبرها و اطلاعیه‌های جدید RTX GAME را از کانال رسمی دنبال کن.</p>
        </div>
        <a href="https://t.me/RTX_GAME_ir" target="_blank" rel="noopener noreferrer">ورود به تلگرام <ArrowLeft size={17} /></a>
      </section>
    </main>
  );
}

function SendIcon() {
  return <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m21 3-7.2 18-3.8-7-7-3.8L21 3Z"/><path d="M10 14 21 3"/></svg>;
}
