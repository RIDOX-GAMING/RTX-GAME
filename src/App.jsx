import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  Link,
  useLocation,
} from "react-router-dom";

import {
  Home as HomeIcon,
  UserRound,
  LogIn,
  LogOut,
  MessageCircle,
  Globe,
  Settings as SettingsIcon,
  Package,
  Send,
  Users,
  ExternalLink,
  Cpu,
} from "lucide-react";

import FarsiMark from "./components/FarsiMark";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Profile from "./pages/Profile";
import Chat from "./pages/Chat";
import DNS from "./pages/DNS";
import Translations from "./pages/Translations";
import TranslationDetails from "./pages/TranslationDetails";
import Settings from "./pages/Settings";
import Configs from "./pages/Configs";

import { useAuth } from "./hooks/useAuth";
import { supabase } from "./lib/supabase";

import "./App.css";
import "./theme.css";
import "./typography.css";

const TEAMMATE_URL = "https://origin-core.github.io/MyMiXO6/";
const FARSI_ORIGIN_ARCHIVE = "https://origin-core.github.io/Farsi-Origin/";

function ProtectedRoute({ children }) {
  const { loading, isAuthenticated } = useAuth();

  if (loading) {
    return (
      <div className="app-loading" dir="rtl">
        <div className="app-loading-icon">
          <Cpu size={27} />
        </div>
        <span>در حال آماده‌سازی RTX GAME...</span>
      </div>
    );
  }

  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return children;
}

function Navbar() {
  const location = useLocation();
  const { user, loading } = useAuth();

  const navItems = [
    { to: "/", label: "خونه", icon: <HomeIcon size={18} /> },
    { to: "/farsisaz-ha", label: "فارسی‌سازها", icon: <FarsiMark size={18} className="sidebar-farsi-mark" /> },
    { to: "/dns", label: "تست اتصال", icon: <Globe size={18} /> },
    { to: "/chat", label: "چت", icon: <MessageCircle size={18} />, authOnly: true },
    { to: "/settings", label: "ترفندهای گیم", icon: <SettingsIcon size={18} /> },
    { to: "/configs", label: "کانفیگ رایگان", icon: <Package size={18} /> },
    { to: "/profile", label: "پروفایل", icon: <UserRound size={18} />, authOnly: true, mobileOnly: true },
  ];

  const visibleItems = navItems.filter((item) => !item.authOnly || user);

  async function logout() {
    try {
      await supabase.auth.signOut();
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      window.location.assign("/");
    }
  }

  return (
    <aside className="site-sidebar" dir="rtl" aria-label="ناوبری اصلی RTX GAME">
      <Link to="/" className="sidebar-brand" aria-label="RTX GAME MIX - خانه">
        <span className="sidebar-brand-mark">
          <img src="/logo.png" alt="RTX GAME" />
        </span>
        <span className="sidebar-brand-copy">
          <strong>RTX GAME MIX</strong>
          <small>GAMING NETWORK</small>
        </span>
      </Link>

      <div className="sidebar-divider" />

      <div className="sidebar-section-label">
        <span className="sidebar-pulse" />
        بخش‌های سایت
      </div>

      <nav className="sidebar-nav">
        {visibleItems.map((item) => {
          const active = item.to === "/"
            ? location.pathname === "/"
            : location.pathname.startsWith(item.to);

          return (
            <Link
              key={item.to}
              to={item.to}
              className={`sidebar-link${active ? " active" : ""}${item.mobileOnly ? " sidebar-mobile-only" : ""}`}
              aria-current={active ? "page" : undefined}
            >
              <span className="sidebar-link-icon">{item.icon}</span>
              <span className="sidebar-link-label">{item.label}</span>
              <span className="sidebar-link-indicator" />
            </Link>
          );
        })}

        <a
          href={TEAMMATE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="sidebar-link sidebar-team-link"
        >
          <span className="sidebar-link-icon"><Users size={18} /></span>
          <span className="sidebar-link-label">هم‌تیمی‌یاب</span>
          <ExternalLink size={13} className="sidebar-external-icon" />
        </a>
      </nav>

      <div className="sidebar-spacer" />

      <div className="sidebar-account">
        <span className="sidebar-section-label">حساب تو</span>
        {!loading && user ? (
          <>
            <Link to="/profile" className="sidebar-account-link">
              <span className="sidebar-account-avatar"><UserRound size={17} /></span>
              <span className="sidebar-account-text">
                <strong>پروفایل من</strong>
                <small>مدیریت اکانت</small>
              </span>
            </Link>
            <button type="button" className="sidebar-logout" onClick={logout}>
              <LogOut size={16} />
              خروج
            </button>
          </>
        ) : !loading ? (
          <div className="sidebar-auth-actions">
            <Link to="/login" className="sidebar-login"><LogIn size={16} /> ورود</Link>
            <Link to="/register" className="sidebar-register">ثبت‌نام</Link>
          </div>
        ) : (
          <div className="sidebar-account-skeleton" />
        )}
      </div>

      <a
        href="https://t.me/RTX_GAME_ir"
        target="_blank"
        rel="noopener noreferrer"
        className="sidebar-telegram"
      >
        <Send size={16} />
        <span>کانال تلگرام</span>
        <ExternalLink size={12} />
      </a>
    </aside>
  );
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
      <Route path="/farsisaz-ha" element={<Translations />} />
      <Route path="/farsisaz-ha/:slug" element={<TranslationDetails />} />
      <Route path="/games" element={<Navigate to="/farsisaz-ha" replace />} />
      <Route path="/rtx-game-mix" element={<Navigate to="/" replace />} />
      <Route path="/dns" element={<DNS />} />
      <Route path="/chat" element={<Chat />} />
      <Route path="/settings" element={<Settings />} />
      <Route path="/configs" element={<ProtectedRoute><Configs /></ProtectedRoute>} />
      <Route path="/home" element={<Navigate to="/" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="app-shell">
        <div className="app-ambient app-ambient-one" aria-hidden="true" />
        <div className="app-ambient app-ambient-two" aria-hidden="true" />
        <Navbar />

        <div className="app-main">
          <div className="page-content">
            <AppRoutes />
          </div>

          <footer className="site-footer" dir="rtl">
            <div className="footer-inner">
              <div className="footer-brand">
                <img src="/logo.png" alt="RTX GAME" className="footer-logo" />
                <div>
                  <strong>RTX GAME</strong>
                  <span>برای این ساختیمش که گیمرها راحت‌تر دور هم جمع شن</span>
                </div>
              </div>
              <span className="footer-copy">© RTX GAME</span>
              <a href={FARSI_ORIGIN_ARCHIVE} target="_blank" rel="noopener noreferrer" className="footer-telegram">
                <ExternalLink size={14} /> آرشیو Farsi-Origin
              </a>
              <a href="https://t.me/RTX_GAME_ir" target="_blank" rel="noopener noreferrer" className="footer-telegram">
                <Send size={14} /> تلگرام
              </a>
            </div>
          </footer>
        </div>
      </div>
    </BrowserRouter>
  );
}
