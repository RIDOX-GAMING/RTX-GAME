import { useEffect, useRef } from "react";
import { ArrowLeft, ArrowUpLeft, Globe, Languages, MessageCircle, Package, Settings2, Users } from "lucide-react";
import { Link } from "react-router-dom";
import "./Home.css";
const stations = [{
  title: "فارسی‌ساز بازی‌ها",
  sub: "ترجمه‌های تیم RTX GAME و دوستان",
  icon: Languages,
  href: "/farsisaz-ha",
  tone: "cyan",
  code: "01"
}, {
  title: "تست اتصال و DNS",
  sub: "بررسی مسیر، تأخیر و وضعیت شبکه",
  icon: Globe,
  href: "/dns",
  tone: "blue",
  code: "02"
}, {
  title: "چت کامیونیتی",
  sub: "گپ و همراهی با گیمرها",
  icon: MessageCircle,
  href: "/chat",
  tone: "violet",
  code: "03"
}, {
  title: "کانفیگ‌های هفتگی",
  sub: "دسترسی به دریافت‌های تازه",
  icon: Package,
  href: "/configs",
  tone: "gold",
  code: "04"
}, {
  title: "ترفندها و تنظیمات",
  sub: "راهنما و تنظیمات کاربردی بازی",
  icon: Settings2,
  href: "/settings",
  tone: "ice",
  code: "05"
}, {
  title: "هم‌تیمی‌یاب",
  sub: "بازیکن برای بازی بعدی پیدا کن",
  icon: Users,
  href: "https://origin-core.github.io/MyMiXO6/",
  tone: "blue",
  code: "↗",
  external: true
}];
function ParticleField() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !host || !ctx) return;
    let raf = 0;
    let visible = true;
    let last = 0;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const points = Array.from({
      length: 76
    }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      speed: 0.000045 + Math.random() * 0.00015,
      drift: (Math.random() - 0.5) * 0.00012,
      size: 0.45 + Math.random() * 1.65,
      alpha: 0.18 + Math.random() * 0.64,
      phase: Math.random() * Math.PI * 2,
      streak: i % 7 === 0
    }));
    const resize = () => {
      const rect = host.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !raf) {
        last = 0;
        raf = requestAnimationFrame(draw);
      }
      if (!visible && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    }, {
      threshold: 0.01
    });
    intersection.observe(host);
    resize();
    function draw(time) {
      if (!visible) {
        raf = 0;
        return;
      }
      const rect = host.getBoundingClientRect();
      const w = rect.width,
        h = rect.height;
      const dt = last ? Math.min(time - last, 32) : 16;
      last = time;
      ctx.clearRect(0, 0, w, h);
      for (const p of points) {
        if (!reduced) {
          p.y -= p.speed * dt;
          p.x += p.drift * dt;
          p.phase += dt * 0.0014;
        }
        if (p.y < -0.03) {
          p.y = 1.03;
          p.x = Math.random();
        }
        if (p.x < -0.03) p.x = 1.03;
        if (p.x > 1.03) p.x = -0.03;
        const x = p.x * w,
          y = p.y * h;
        const flicker = 0.64 + Math.sin(p.phase) * 0.36;
        const alpha = p.alpha * flicker;
        const glow = ctx.createRadialGradient(x, y, 0, x, y, p.size * 5);
        glow.addColorStop(0, "rgba(132,226,255," + alpha * 0.55 + ")");
        glow.addColorStop(1, "rgba(43,148,220,0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, p.size * 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(205,241,255," + alpha + ")";
        ctx.beginPath();
        ctx.arc(x, y, p.size, 0, Math.PI * 2);
        ctx.fill();
        if (p.streak && !reduced) {
          ctx.strokeStyle = "rgba(108,205,247," + alpha * 0.28 + ")";
          ctx.lineWidth = 0.65;
          ctx.beginPath();
          ctx.moveTo(x, y + 2);
          ctx.lineTo(x - p.drift * 18000, y + 16);
          ctx.stroke();
        }
      }
      if (!reduced) raf = requestAnimationFrame(draw);
      else raf = 0;
    }
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      intersection.disconnect();
    };
  }, []);
  return <canvas ref={ref} className="portal-particles" aria-hidden="true" />;
}
function EnergyCore() {
  return <div className="portal-visual-art" aria-hidden="true">
      <div className="portal-ray-stack">
        <i className="portal-ray ray-a" /><i className="portal-ray ray-b" />
        <i className="portal-ray ray-c" /><i className="portal-ray ray-d" />
        <i className="portal-ray ray-e" /><i className="portal-ray ray-f" />
        <i className="portal-ray ray-g" /><i className="portal-ray ray-h" />
        <i className="portal-ray ray-i" /><i className="portal-ray ray-j" />
      </div>
      <div className="portal-light-column" />
      <div className="portal-light-halo halo-large" />
      <div className="portal-light-halo halo-small" />
      <div className="portal-energy-ring ring-back" />
      <div className="portal-energy-ring ring-mid" />
      <div className="portal-energy-ring ring-front" />
      <div className="portal-energy-core" />
      <div className="portal-orbit-dash dash-one" />
      <div className="portal-orbit-dash dash-two" />
      <div className="portal-energy-sparks"><i /><i /><i /><i /><i /><i /><i /></div>
    </div>;
}

export default function Home() {
  const stage = useRef(null);
  const move = (event) => {
    if (event.pointerType === "touch" || !stage.current) return;
    const rect = stage.current.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    stage.current.style.setProperty("--pointer-x", ((x - 0.5) * 2).toFixed(3));
    stage.current.style.setProperty("--pointer-y", ((y - 0.5) * 2).toFixed(3));
  };
  const reset = () => {
    if (!stage.current) return;
    stage.current.style.setProperty("--pointer-x", "0");
    stage.current.style.setProperty("--pointer-y", "0");
  };
  return <main className="rtx-portal-home" dir="rtl">
      <div className="portal-noise" aria-hidden="true" />
      <section className="portal-hero" ref={stage} onPointerMove={move} onPointerLeave={reset}>
        <div className="portal-grid-lines" aria-hidden="true" />
        <div className="portal-vignette" aria-hidden="true" />
        <ParticleField />
        <div className="portal-topline">
          <div className="portal-brand">
            <span className="portal-brand-emblem"><span>RTX</span><i /></span>
            <span><strong>RTX GAME MIX</strong><small>GAMING NETWORK / 2026</small></span>
          </div>
          <div className="portal-live-state"><i /> RTX GAME / GAMING HUB</div>
        </div>

        <div className="portal-hero-content">
          <div className="portal-copy">
            <div className="portal-kicker"><span /> RTX GAME <b> / </b> GAMING HUB</div>
            <h1>دنیای گیمینگت
              <span>یک‌جا جمع شده.</span>
            </h1>
            <p className="portal-description">
              فارسی‌ساز بازی‌ها، ابزارهای اتصال، کانفیگ‌ها و کامیونیتی گیمرها؛
              همه از یک نقطه در دسترس‌اند.
            </p>
            <div className="portal-actions">
              <Link className="portal-button primary" to="/farsisaz-ha">
                <Languages size={18} /> مشاهده فارسی‌سازها <ArrowLeft size={17} />
              </Link>
              <Link className="portal-button secondary" to="/dns">
                <Globe size={17} /> تست اتصال
              </Link>
            </div>
            <div className="portal-proofline">
              <span>ابزارهای گیمینگ</span><i />
              <span>کامیونیتی گیمرها</span>
            </div>
          </div>
          <div className="portal-visual">
            <EnergyCore />
            <div className="portal-visual-label label-top"><span>RTX / ENERGY FIELD</span><i /></div>
            <div className="portal-visual-label label-bottom"><i /> <span>GAMING NETWORK</span></div>
            <div className="portal-visual-coordinate coord-left">01 / 06</div>
            <div className="portal-visual-coordinate coord-right">RTX CORE</div>
          </div>
          <nav className="portal-quick-links" aria-label="دسترسی سریع به بخش‌های سایت">
            <div className="portal-quick-head">
              <span>QUICK ACCESS / 06</span>
              <strong>از کجا شروع کنیم؟</strong>
            </div>
            {stations.map((station, index) => {
              const Icon = station.icon;
              const content = <>
                <span className="quick-index">0{index + 1}</span>
                <span className="quick-icon"><Icon size={18} /></span>
                <span className="quick-copy"><strong>{station.title}</strong><small>{station.sub}</small></span>
                <span className="quick-arrow">{station.external ? <ArrowUpLeft size={15} /> : <ArrowLeft size={15} />}</span>
              </>;
              return station.external
                ? <a key={station.title} href={station.href} target="_blank" rel="noreferrer" className="portal-quick-row">{content}</a>
                : <Link key={station.title} to={station.href} className="portal-quick-row">{content}</Link>;
            })}
          </nav>
        </div>
      </section>

      <footer className="portal-footer-note"><span>RTX GAME MIX</span><i /> BUILT FOR GAMERS</footer>
    </main>;
}