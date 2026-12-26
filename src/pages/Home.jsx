import {
  ArrowLeft, ArrowUpLeft, Globe, MessageCircle, Settings, Package,
  UserRound, Users, Send, Sparkles,
} from "lucide-react";
import { Link } from "react-router-dom";
import FarsiMark from "../components/FarsiMark";
import SaturnScene from "../components/SaturnScene";
import "./Home.css";

const TEAMMATE_URL = "https://origin-core.github.io/MyMiXO6/";
const FARSI_ORIGIN_URL = "https://origin-core.github.io/Farsi-Origin/";

const orbitSections = [
  {
    title: "فارسی‌سازها",
    subtitle: "ترجمه‌ی بازی‌های PC",
    icon: <FarsiMark size={21} />,
    to: "/farsisaz-ha",
    x: 24,
    y: 25,
    tone: "gold",
  },
  {
    title: "تست اتصال",
    subtitle: "بررسی وضعیت شبکه و DNS",
    icon: <Globe size={20} />,
    to: "/dns",
    x: 76,
    y: 25,
    tone: "cyan",
  },
  {
    title: "چت عمومی",
    subtitle: "گپ با کامیونیتی",
    icon: <MessageCircle size={20} />,
    to: "/chat",
    x: 9,
    y: 51,
    tone: "red",
  },
  {
    title: "کانفیگ هفتگی",
    subtitle: "دریافت‌های هفتگی",
    icon: <Package size={20} />,
    to: "/configs",
    x: 91,
    y: 51,
    tone: "gold",
  },
  {
    title: "ترفندهای گیم",
    subtitle: "راهنما و تنظیمات بازی",
    icon: <Settings size={20} />,
    to: "/settings",
    x: 27,
    y: 78,
    tone: "violet",
  },
  {
    title: "پروفایل",
    subtitle: "حساب و مشخصات بازیکن",
    icon: <UserRound size={20} />,
    to: "/profile",
    x: 73,
    y: 78,
    tone: "silver",
  },
];

function OrbitLink({ item, index }) {
  return (
    <Link
      to={item.to}
      className={`home-orbit-link tone-${item.tone}`}
      style={{
        "--orbit-x": `${item.x}%`,
        "--orbit-y": `${item.y}%`,
        "--orbit-delay": `${index * -0.62}s`,
      }}
      aria-label={`${item.title}؛ ${item.subtitle}`}
    >
      <span className="home-orbit-icon">{item.icon}</span>
      <span className="home-orbit-tooltip">
        <strong>{item.title}</strong>
        <small>{item.subtitle}</small>
      </span>
    </Link>
  );
}

export default function Home() {
  return (
    <main className="home-page" dir="rtl">
      <div className="home-space-grain" aria-hidden="true" />
      <header className="home-hero-heading">
        <span className="home-eyebrow">
          <i />
          RTX GAME MIX <b> / </b> MiXO6 NETWORK
        </span>
        <h1>
          دنیای گیمینگ،
          <em> توی یک مدار.</em>
        </h1>
        <p>از ایستگاه‌های مدار وارد بخش موردنظرت شو.</p>
      </header>

      <section className="home-saturn-stage" aria-label="مدار تعاملی بخش‌های RTX GAME">
        <div className="home-nebula-glow glow-left" aria-hidden="true" />
        <div className="home-nebula-glow glow-right" aria-hidden="true" />
        <div className="home-orbit-guide orbit-guide-back" aria-hidden="true" />
        <div className="home-orbit-guide orbit-guide-front" aria-hidden="true" />
        <SaturnScene />
        <div className="home-saturn-moon-orbit" aria-hidden="true"><span className="home-saturn-moon" /></div>
        <div className="home-saturn-brand" aria-hidden="true">
          <span>RTX GAME</span>
          <i />
          <small>INTERACTIVE GAMING ORBIT</small>
        </div>

        <nav className="home-orbit-navigation" aria-label="انتخاب بخش سایت">
          {orbitSections.map((item, index) => (
            <OrbitLink item={item} index={index} key={item.to} />
          ))}
          <a
            href={TEAMMATE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="home-orbit-link home-orbit-team tone-blue"
            style={{ "--orbit-x": "50%", "--orbit-y": "8%", "--orbit-delay": "-2.4s" }}
            aria-label="هم‌تیمی‌یاب؛ بازیکن‌های جدید پیدا کن"
          >
            <span className="home-orbit-icon"><Users size={20} /></span>
            <span className="home-orbit-tooltip">
              <strong>هم‌تیمی‌یاب</strong>
              <small>بازیکن‌های جدید پیدا کن</small>
            </span>
            <ArrowUpLeft className="home-orbit-external" size={12} />
          </a>
        </nav>

        <div className="home-stage-coordinate coordinate-left" aria-hidden="true">ORBIT  /  001</div>
        <div className="home-stage-coordinate coordinate-right" aria-hidden="true">LIVE SYSTEM</div>
        <div className="home-stage-instruction">
          <span className="home-instruction-pulse" />
          یکی از ایستگاه‌ها رو انتخاب کن
          <Sparkles size={13} />
        </div>
      </section>

      <div className="home-mobile-links" aria-label="بخش‌های سایت">
        {orbitSections.map((item) => (
          <Link to={item.to} key={item.to}>
            {item.icon}
            <span>{item.title}</span>
            <ArrowLeft size={14} />
          </Link>
        ))}
        <a href={TEAMMATE_URL} target="_blank" rel="noopener noreferrer">
          <Users size={19} />
          <span>هم‌تیمی‌یاب</span>
          <ArrowUpLeft size={14} />
        </a>
      </div>

      <section className="home-telegram-strip">
        <div className="home-telegram-icon"><Send size={23} /></div>
        <div className="home-telegram-copy">
          <span>RTX GAME / TELEGRAM</span>
          <h2>فارسی‌ساز بازی‌ات رو پیدا نکردی؟</h2>
          <p>درخواستت رو بفرست تا برای اضافه شدنش بررسی کنیم.</p>
        </div>
        <a href="https://t.me/RTX_GAME_ir" target="_blank" rel="noopener noreferrer">
          ورود به کانال تلگرام <ArrowLeft size={16} />
        </a>
        <a className="home-farsi-origin-link" href={FARSI_ORIGIN_URL} target="_blank" rel="noopener noreferrer">
          آرشیو Farsi-Origin <ArrowUpLeft size={14} />
        </a>
      </section>
    </main>
  );
}
