import {
  ArrowLeft,
  Gamepad2,
  Globe,
  MessageCircle,
  Settings,
  Zap,
  Package,
  UserRound,
} from "lucide-react";

import { Link } from "react-router-dom";

import "./Home.css";

const sections = [
  { title: "بازی‌ها", subtitle: "بازی‌های منتخب", icon: <Gamepad2 size={26} />, to: "/games", tag: "GAMES HUB" },
  { title: "DNS هوشمند", subtitle: "ابزارهای اتصال و شبکه", icon: <Globe size={26} />, to: "/dns", tag: "NETWORK LAB" },
  { title: "انجمن گیمرها", subtitle: "گفت‌وگو با کامیونیتی", icon: <MessageCircle size={26} />, to: "/chat", tag: "COMMUNITY" },
  { title: "تنظیمات بازی", subtitle: "راهنما و تنظیمات گیمینگ", icon: <Settings size={26} />, to: "/settings", tag: "GAME TUNING" },
  { title: "کانفیگ هفتگی", subtitle: "دریافت کانفیگ حساب‌شده", icon: <Package size={26} />, to: "/configs", tag: "WEEKLY DROP" },
  { title: "پروفایل", subtitle: "حساب کاربری شما", icon: <UserRound size={26} />, to: "/profile", tag: "PLAYER ID" },
];

export default function Home() {
  return (
    <main className="home-page" dir="rtl">
      <div className="home-grid" aria-hidden="true" />

      <section className="hero-section">
        <div className="hero-content">
          <span className="hero-badge"><Zap size={15} /> RTX GAME COMMUNITY</span>
          <h1>دنیای گیمینگ<br /><span>RTX GAME</span></h1>
          <p>یک هاب گیمینگ برای گیمرها؛ بازی‌ها، DNS، تنظیمات، چت و محتوای گیمینگ در یکجا.</p>
          <div className="hero-actions">
            <Link to="/games" className="hero-primary"><Gamepad2 size={19} /> مشاهده بازی‌ها <ArrowLeft size={17} /></Link>
            <Link to="/dns" className="hero-secondary"><Globe size={18} /> ابزار شبکه</Link>
          </div>
        </div>

        <div className="hero-visual" aria-label="فهرست چرخشی بخش‌های RTX GAME">
          <div className="hero-ring ring-one" aria-hidden="true" />
          <div className="hero-ring ring-two" aria-hidden="true" />
          <div className="hero-controller" aria-hidden="true"><Gamepad2 size={116} strokeWidth={1.1} /></div>
          <div className="section-orbit">
            <div className="section-orbit-track">
              {sections.map((section) => (
                <Link className="orbit-card" to={section.to} key={section.tag}>
                  <span className="orbit-card-icon">{section.icon}</span>
                  <span className="orbit-card-tag">{section.tag}</span>
                  <strong>{section.title}</strong>
                  <small>{section.subtitle}</small>
                  <ArrowLeft className="orbit-card-arrow" size={17} />
                </Link>
              ))}
            </div>
          </div>
          <span className="orbit-hint">برای توقف، روی یک کارت برو</span>
        </div>
      </section>

      <section className="home-features" aria-label="دسترسی سریع به بخش‌ها">
        {sections.slice(0, 4).map((section) => (
          <FeatureCard key={section.tag} icon={section.icon} title={section.title} text={section.subtitle} link={section.to} />
        ))}
      </section>

      <section className="home-telegram">
        <div>
          <span>RTX GAME OFFICIAL CHANNEL</span>
          <h2>همراه ما در تلگرام</h2>
          <p>اخبار، آپدیت‌ها و محتوای جدید RTX GAME را دنبال کن.</p>
        </div>
        <a href="https://t.me/RTX_GAME_ir" target="_blank" rel="noreferrer">ورود به کانال <ArrowLeft size={18} /></a>
      </section>
    </main>
  );
}

function FeatureCard({ icon, title, text, link }) {
  return (
    <Link to={link} className="feature-card">
      <div className="feature-icon">{icon}</div>
      <div><h3>{title}</h3><p>{text}</p></div>
      <ArrowLeft className="feature-arrow" size={18} />
    </Link>
  );
}
