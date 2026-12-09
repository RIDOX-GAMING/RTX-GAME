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

const outerOrbitWords = [
  "RTX", "GLITCH", "NOVA", "PIXEL", "ORBIT", "GAME", "VOID", "LEVEL",
  "R-T-X", "SYSTEM", "NEBULA", "PLAYER", "SHIFT", "HYPER", "CORE", "G A M E",
  "STARDUST", "BOOST", "VECTOR", "NEXUS", "QUEST", "RIFT", "COSMIC", "PLAY",
  "RTX", "SIGNAL", "WARP", "GAMING", "PULSE", "ZERO", "STAR", "MODE",
];
const innerOrbitWords = [
  "G A M E", "R T X", "ENERGY", "LOADING", "NIGHT", "FPS", "NOVA", "PLAYER",
  "COMBO", "PIXEL", "ORBITAL", "RENDER", "DREAM", "GLITCH", "LEVEL UP", "RIFT",
  "RTX GAME", "HORIZON", "SPARK", "QUEST", "BOOST", "NEON", "VOID", "PLAY",
  "G A M E", "SYSTEM", "STELLAR", "SHIFT", "VECTOR", "NEXUS",
];

const escapeLetters = [
  { letter: "R", startX: "16%", startY: "32%", targetX: "30%", targetY: "52%", delay: "0ms" },
  { letter: "T", startX: "32%", startY: "14%", targetX: "36%", targetY: "52%", delay: "55ms" },
  { letter: "X", startX: "78%", startY: "28%", targetX: "42%", targetY: "52%", delay: "110ms" },
  { letter: "G", startX: "88%", startY: "52%", targetX: "54%", targetY: "52%", delay: "165ms" },
  { letter: "A", startX: "80%", startY: "78%", targetX: "60%", targetY: "52%", delay: "220ms" },
  { letter: "M", startX: "45%", startY: "90%", targetX: "66%", targetY: "52%", delay: "275ms" },
  { letter: "E", startX: "12%", startY: "68%", targetX: "72%", targetY: "52%", delay: "330ms" },
];

function updateBrandMotion(event) {
  if (event.pointerType === "touch") return;
  const rect = event.currentTarget.getBoundingClientRect();
  const x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
  const y = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
  event.currentTarget.style.setProperty("--pointer-x", \`\${(x * 100).toFixed(1)}%\`);
  event.currentTarget.style.setProperty("--pointer-y", \`\${(y * 100).toFixed(1)}%\`);
}

function resetBrandMotion(event) {
  event.currentTarget.style.setProperty("--pointer-x", "50%");
  event.currentTarget.style.setProperty("--pointer-y", "45%");
}

function WordOrbit({ words, className, radius }) {
  return (
    <div className={\`brand-word-orbit \${className}\`} aria-hidden="true">
      {words.map((word, index) => {
        const angle = (360 / words.length) * index;
        return (
          <span
            key={\`\${word}-\${index}\`}
            style={{
              "--orbit-angle": \`\${angle}deg\`,
              "--orbit-counter-angle": \`\${-angle}deg\`,
              "--orbit-radius": radius,
              "--word-delay": \`\${-(index % 12) * 0.42}s\`,
            }}
          >
            {word}
          </span>
        );
      })}
    </div>
  );
}

const sections = [
  { title: "بازی‌ها", subtitle: "بازی‌های باحال و تازه", icon: <Gamepad2 size={21} />, to: "/games", tag: "GAMES HUB", tone: "blue" },
  { title: "تست اتصال", subtitle: "ببین اتصالت چه وضعیه", icon: <Globe size={21} />, to: "/dns", tag: "NETWORK LAB", tone: "cyan" },
  { title: "چت عمومی", subtitle: "با بقیه گپ بزن", icon: <MessageCircle size={21} />, to: "/chat", tag: "COMMUNITY", tone: "red" },
  { title: "ترفندهای گیم", subtitle: "تنظیمات و نکته‌های بازی", icon: <Settings size={21} />, to: "/settings", tag: "GAME TUNING", tone: "violet" },
  { title: "کانفیگ هفتگی", subtitle: "هر هفته یه دریافت رایگان", icon: <Package size={21} />, to: "/configs", tag: "WEEKLY DROP", tone: "gold" },
  { title: "پروفایل", subtitle: "اطلاعات اکانتت", icon: <UserRound size={21} />, to: "/profile", tag: "PLAYER ID", tone: "silver" },
];

export default function Home() {
  return (
    <main className="home-page" dir="rtl">
      <div className="home-grid" aria-hidden="true" />
      <div className="home-vignette" aria-hidden="true" />

      <section className="home-hero">
        <div className="home-hero-copy">
          <div className="home-eyebrow"><span className="home-eyebrow-line" /> RTX GAME / PLAYER NETWORK</div>
          <span className="home-kicker"><Sparkles size={14} /> همه‌چی گیمینگ، یه‌جا</span>
          <h1>بازی رو شروع کن؛<br /><em>بقیه‌ش با ما.</em></h1>
          <p className="home-intro">
            بازی پیدا کن، تنظیماتتو بهتر کن، با بقیه گپ بزن و هم‌تیمی پیدا کن؛ همه‌ش همین‌جاست.
          </p>

          <div className="home-actions">
            <Link to="/games" className="home-primary-action">
              <Gamepad2 size={18} /> بریم سراغ بازی‌ها <ArrowLeft size={17} />
            </Link>
            <a href={TEAMMATE_URL} target="_blank" rel="noopener noreferrer" className="home-secondary-action">
              <Users size={18} /> هم‌تیمی پیدا کن <ArrowUpLeft size={16} />
            </a>
          </div>

          <div className="home-proof-row">
            <div className="home-proof-item"><span className="home-proof-icon"><ShieldCheck size={16} /></span><span><strong>چند ابزار، یه‌جا</strong><small>همه‌چی دم دستته</small></span></div>
            <span className="home-proof-separator" />
            <div className="home-proof-item"><span className="home-proof-icon blue"><Zap size={16} /></span><span><strong>روون و جمع‌وجور</strong><small>بدون شلوغ‌بازی</small></span></div>
          </div>
        </div>

        <div
          className="home-hero-stage home-brand-stage"
          aria-label="سیاره‌ی زحل RTX GAME؛ با بردن موس روی سیاره، حروف از مدار بیرون می‌آیند و نوشته‌ی RTX GAME را می‌سازند"
          tabIndex={0}
          onPointerMove={updateBrandMotion}
          onPointerLeave={resetBrandMotion}
        >
          <div className="brand-cursor-glow" aria-hidden="true" />
          <div className="brand-deep-space" aria-hidden="true" />
          <div className="brand-starfield" aria-hidden="true">
            {Array.from({ length: 28 }, (_, index) => <i key={index} />)}
          </div>

          <div className="brand-orbit-track brand-orbit-track-back" aria-hidden="true" />
          <div className="brand-orbit-track brand-orbit-track-front" aria-hidden="true" />
          <WordOrbit words={outerOrbitWords} className="brand-word-orbit-outer" radius="clamp(128px, 19vw, 218px)" />
          <WordOrbit words={innerOrbitWords} className="brand-word-orbit-inner" radius="clamp(98px, 14vw, 160px)" />

          <div className="brand-saturn-planet" aria-hidden="true">
            <span className="brand-planet-atmosphere" />
            <span className="brand-planet-surface" />
            <span className="brand-planet-shadow" />
            <span className="brand-planet-storm storm-one" />
            <span className="brand-planet-storm storm-two" />
            <span className="brand-planet-crater crater-one" />
            <span className="brand-planet-crater crater-two" />
            <span className="brand-planet-glint" />
          </div>

          <div className="brand-escape-letters" aria-hidden="true">
            {escapeLetters.map((item) => (
              <span
                key={item.letter}
                style={{
                  "--start-x": item.startX,
                  "--start-y": item.startY,
                  "--target-x": item.targetX,
                  "--target-y": item.targetY,
                  "--escape-delay": item.delay,
                }}
              >
                {item.letter}
              </span>
            ))}
          </div>

          <div className="brand-formed-logo" aria-hidden="true">
            <span>RTX</span><i /><span>GAME</span>
            <b className="brand-logo-flare flare-one" />
            <b className="brand-logo-flare flare-two" />
            <b className="brand-logo-flare flare-three" />
          </div>

          <div className="brand-orbit-node node-one" aria-hidden="true" />
          <div className="brand-orbit-node node-two" aria-hidden="true" />
          <div className="brand-orbit-node node-three" aria-hidden="true" />
          <div className="brand-stage-caption">
            <span className="brand-stage-caption-dot" />
            <span>موس رو بیار روی زحل</span>
            <Sparkles size={13} />
          </div>
          <div className="brand-corner brand-corner-left" aria-hidden="true">ORBIT / 001</div>
          <div className="brand-corner brand-corner-right" aria-hidden="true">RTX SYSTEM</div>
        </div>
      </section>

      <section className="home-section-heading">
        <div>
          <span className="home-section-eyebrow">EXPLORE RTX</span>
          <h2>از کدوم بخش شروع کنیم؟</h2>
          <p>هر چی لازم داری، از همین‌جا برو سراغش.</p>
        </div>
        <span className="home-section-index">01 <i /> 07</span>
      </section>

      <section className="home-modules" aria-label="دسترسی سریع به بخش‌های سایت">
        {sections.map((section, index) => (
          <Link to={section.to} className={\`home-module-card tone-\${section.tone}\`} key={section.tag}>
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
          <small>بازیکن پیدا کن و تیمت رو جمع کن</small>
          <span className="home-module-arrow"><ArrowUpLeft size={16} /></span>
        </a>
      </section>

      <section className="home-channel-panel">
        <div className="home-channel-emblem"><SendIcon /></div>
        <div className="home-channel-copy">
          <span>RTX GAME / OFFICIAL CHANNEL</span>
          <h2>از خبرهای جدید جا نمونی.</h2>
          <p>آپدیت‌ها و خبرهای RTX GAME رو تو کانال تلگرام ببین.</p>
        </div>
        <a href="https://t.me/RTX_GAME_ir" target="_blank" rel="noopener noreferrer">بزن بریم تلگرام <ArrowLeft size={17} /></a>
      </section>
    </main>
  );
}

function SendIcon() {
  return <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m21 3-7.2 18-3.8-7-7-3.8L21 3Z"/><path d="M10 14 21 3"/></svg>;
}
