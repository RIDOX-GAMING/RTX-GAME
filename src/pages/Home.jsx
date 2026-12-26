import { useEffect, useRef, useState } from "react";
import {
  Activity, ArrowLeft, ArrowUpLeft, Globe2, MessageCircle,
  Package, Settings2, Sparkles, Users, UserRound, Zap,
} from "lucide-react";
import { Link } from "react-router-dom";
import FarsiMark from "../components/FarsiMark";
import "./Home.css";

const TEAMMATE_URL = "https://origin-core.github.io/MyMiXO6/";

const portalItems = [
  { id: "translations", title: "فارسی‌سازها", tag: "PERSIAN PATCHES", note: "ترجمه بازی‌های PC", to: "/farsisaz-ha", icon: <FarsiMark size={22} />, tone: "gold", position: "portal-translations" },
  { id: "dns", title: "تست اتصال", tag: "NETWORK LAB", note: "بررسی پاسخ DNS", to: "/dns", icon: <Globe2 size={22} />, tone: "cyan", position: "portal-dns" },
  { id: "chat", title: "چت عمومی", tag: "COMMUNITY", note: "گپ با گیمرها", to: "/chat", icon: <MessageCircle size={22} />, tone: "violet", position: "portal-chat" },
  { id: "configs", title: "کانفیگ هفتگی", tag: "WEEKLY DROP", note: "دریافت کانفیگ", to: "/configs", icon: <Package size={22} />, tone: "gold", position: "portal-configs" },
  { id: "settings", title: "ترفندهای گیم", tag: "GAME TUNING", note: "تنظیمات بازی", to: "/settings", icon: <Settings2 size={22} />, tone: "red", position: "portal-settings" },
  { id: "profile", title: "پروفایل", tag: "PLAYER ID", note: "حساب کاربری", to: "/profile", icon: <UserRound size={22} />, tone: "silver", position: "portal-profile" },
  { id: "team", title: "هم‌تیمی‌یاب", tag: "TEAMMATE FINDER", note: "تیمت رو جمع کن", external: TEAMMATE_URL, icon: <Users size={22} />, tone: "cyan", position: "portal-team" },
];

function PortalAnchor({ item, className }) {
  const content = (
    <>
      <span className="portal-anchor-ring">
        <span className="portal-anchor-icon">{item.icon}</span>
      </span>
      <span className="portal-anchor-copy">
        <b>{item.title}</b>
        <small>{item.tag}</small>
      </span>
      <span className="portal-anchor-arrow"><ArrowLeft size={15} /></span>
    </>
  );

  if (item.external) {
    return <a className={className} href={item.external} target="_blank" rel="noopener noreferrer">{content}</a>;
  }

  return <Link className={className} to={item.to}>{content}</Link>;
}

export default function Home() {
  const [brandRevealed, setBrandRevealed] = useState(false);
  const stageRef = useRef(null);

  useEffect(() => {
    document.body.classList.add("rtx-home-active");

    const updateScrollMode = () => {
      const threshold = Math.min(window.innerHeight * 0.48, window.innerHeight - 100);
      document.body.classList.toggle("rtx-home-scrolled", window.scrollY > threshold);
    };

    updateScrollMode();
    window.addEventListener("scroll", updateScrollMode, { passive: true });

    const revealNodes = document.querySelectorAll(".home-reveal");
    let observer;
    if ("IntersectionObserver" in window) {
      observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -35px 0px" });
      revealNodes.forEach((node) => observer.observe(node));
    } else {
      revealNodes.forEach((node) => node.classList.add("is-visible"));
    }

    return () => {
      window.removeEventListener("scroll", updateScrollMode);
      observer?.disconnect();
      document.body.classList.remove("rtx-home-active", "rtx-home-scrolled");
    };
  }, []);

  function trackPointer(event) {
    if (event.pointerType === "touch") return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    event.currentTarget.style.setProperty("--pointer-x", x + "%");
    event.currentTarget.style.setProperty("--pointer-y", y + "%");
    const planet = stageRef.current?.querySelector(".home-core-planet");
    planet?.style.setProperty("--tilt-x", ((0.5 - y / 100) * 11).toFixed(2) + "deg");
    planet?.style.setProperty("--tilt-y", ((x / 100 - 0.5) * 15).toFixed(2) + "deg");
  }

  function resetPointer(event) {
    event.currentTarget.style.setProperty("--pointer-x", "50%");
    event.currentTarget.style.setProperty("--pointer-y", "45%");
    const planet = stageRef.current?.querySelector(".home-core-planet");
    planet?.style.setProperty("--tilt-x", "0deg");
    planet?.style.setProperty("--tilt-y", "0deg");
  }

  return (
    <main className="home-page" dir="rtl">
      <section
        className="home-planet-stage"
        ref={stageRef}
        onPointerMove={trackPointer}
        onPointerLeave={resetPointer}
        aria-label="جهان درگاه‌های RTX GAME"
      >
        <div className="home-space-grid" aria-hidden="true" />
        <div className="home-space-glow home-space-glow-one" aria-hidden="true" />
        <div className="home-space-glow home-space-glow-two" aria-hidden="true" />
        <div className="home-starfield" aria-hidden="true">
          {Array.from({ length: 42 }, (_, index) => <i key={index} style={{ top: ((index * 37) % 97) + "%", left: ((index * 61) % 99) + "%", animationDelay: "-" + ((index % 9) * 0.43) + "s" }} />)}
        </div>

        <div className="home-side-rail home-side-rail-left" aria-hidden="true">
          <span className="home-rail-kicker">RTX / DEEP SPACE</span>
          <strong>07</strong>
          <small>GATEWAYS</small>
          <i className="home-rail-rule" />
          <span className="home-rail-coordinates">35° 41′ 12″ N<br />51° 23′ 08″ E</span>
        </div>
        <div className="home-side-rail home-side-rail-right" aria-hidden="true">
          <span className="home-rail-kicker">NETWORK / MiXO6</span>
          <div className="home-rail-planet"><i /><b /></div>
          <small>EXPLORE THE UNIVERSE</small>
          <i className="home-rail-rule" />
          <span className="home-rail-coordinates">PLAY · CREATE · CONNECT</span>
        </div>

        <div className="home-orbit-field">
          <div className="home-orbit-line orbit-line-one" aria-hidden="true" />
          <div className="home-orbit-line orbit-line-two" aria-hidden="true" />
          <div className="home-orbit-line orbit-line-three" aria-hidden="true" />
          <div className="home-orbit-line orbit-line-four" aria-hidden="true" />
          <div className="home-satellite-planet satellite-one" aria-hidden="true"><i /></div>
          <div className="home-satellite-planet satellite-two" aria-hidden="true"><i /></div>
          <div className="home-satellite-planet satellite-three" aria-hidden="true"><i /></div>
          <div className="home-satellite-planet satellite-four" aria-hidden="true"><i /></div>

          {portalItems.map((item) => (
            <PortalAnchor
              key={item.id}
              item={item}
              className={"home-orbit-portal " + item.position + " tone-" + item.tone}
            />
          ))}

          <div
            className={"home-core-planet" + (brandRevealed ? " is-revealed" : "")}
            role="button"
            tabIndex={0}
            aria-label="نمایش نوشته RTX GAME"
            onPointerEnter={() => setBrandRevealed(true)}
            onFocus={() => setBrandRevealed(true)}
            onClick={() => setBrandRevealed(true)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") setBrandRevealed(true);
            }}
          >
            <span className="home-core-aura" />
            <span className="home-core-ring home-core-ring-back" />
            <span className="home-core-ring home-core-ring-mid" />
            <div className="home-core-body">
              <span className="home-core-continent continent-one" />
              <span className="home-core-continent continent-two" />
              <span className="home-core-cloud cloud-one" />
              <span className="home-core-cloud cloud-two" />
              <span className="home-core-shadow" />
              <span className="home-core-glint" />
            </div>
            <span className="home-core-ring home-core-ring-front" />
            <span className="home-core-ring home-core-ring-highlight" />
            <span className="home-core-logo" aria-hidden="true">
              {["R", "T", "X", " ", "G", "A", "M", "E"].map((letter, index) => (
                <span key={index} style={{ "--letter-index": index }}>{letter === " " ? "\u00a0" : letter}</span>
              ))}
            </span>
            <span className="home-core-hint"><Sparkles size={12} /> RTX CORE</span>
          </div>
        </div>

        <div className="home-stage-coordinate home-stage-coordinate-left">RTX / ORBIT 001</div>
        <div className="home-stage-coordinate home-stage-coordinate-right">MiXO6 NETWORK</div>
        <span className="home-stage-index" aria-hidden="true">RTX / 2026</span>
        <div className="home-stage-bottom-note">
          <span className="home-live-dot" />
          <span>برای باز شدن نام RTX GAME، نشانگر را روی سیارهٔ مرکزی ببر</span>
          <ArrowUpLeft size={14} />
        </div>

        <nav className="home-bottom-nav" aria-label="درگاه‌های سریع">
          {portalItems.map((item) => (
            <PortalAnchor
              key={item.id}
              item={item}
              className={"home-bottom-nav-item tone-" + item.tone}
            />
          ))}
        </nav>

        <a className="home-scroll-cue" href="#rtx-portals" aria-label="رفتن به درگاه‌ها">
          <span>SCROLL TO EXPLORE</span>
          <i><ArrowUpLeft size={15} /></i>
        </a>
      </section>

      <section className="home-portals-section" id="rtx-portals">
        <div className="home-section-heading home-reveal">
          <div>
            <span className="home-section-eyebrow"><span /> RTX GAME UNIVERSE</span>
            <h1>وارد دنیای خودت شو.</h1>
            <p>هر درگاه، یک بخش از جهان RTX GAME است.</p>
          </div>
          <div className="home-section-stamp"><Zap size={17} /><span>7 PORTALS</span></div>
        </div>

        <div className="home-gateway-grid">
          {portalItems.map((item, index) => (
            <div className="home-reveal" key={item.id} style={{ "--reveal-delay": (index * 65) + "ms" }}>
              <PortalAnchor
                item={item}
                className={"home-gateway-card tone-" + item.tone}
              />
            </div>
          ))}
        </div>

        <div className="home-channel-card home-reveal">
          <div className="home-channel-orb"><MessageCircle size={25} /></div>
          <div>
            <span>RTX GAME / TELEGRAM</span>
            <h2>از خبرهای تازه جا نمونی.</h2>
            <p>اطلاعیه‌ها و انتشارهای جدید را در کانال رسمی دنبال کن.</p>
          </div>
          <a href="https://t.me/RTX_GAME_ir" target="_blank" rel="noopener noreferrer">
            ورود به تلگرام <ArrowUpLeft size={16} />
          </a>
        </div>

        <div className="home-footer-signature">
          <span>RTX GAME</span>
          <i />
          <span>PLAY · CREATE · CONNECT</span>
          <i />
          <span>MiXO6</span>
        </div>
      </section>
    </main>
  );
}
