import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  Gamepad2,
} from "lucide-react";

import {
  loginUser,
  loginWithGoogle,
} from "../services/auth";

import "./Auth.css";

export default function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] =
    useState(false);

  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");

    if (!email.trim()) {
      setError("اول ایمیلت رو وارد کن.");
      return;
    }

    if (!password) {
      setError("رمز عبورت رو وارد کن.");
      return;
    }

    setLoading(true);

    try {
      await loginUser(
        email.trim().toLowerCase(),
        password
      );

      navigate("/");
    } catch (err) {
      console.error("Login error:", err);

      setError(
        "ایمیل یا رمزت درست نیست."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    setError("");
    setGoogleLoading(true);

    try {
      await loginWithGoogle();
    } catch (err) {
      console.error(
        "Google login error:",
        err
      );

      setError(
        err?.message ||
          "ورود با گوگل انجام نشد؛ دوباره امتحان کن."
      );

      setGoogleLoading(false);
    }
  }

  return (
    <main
      className="auth-page"
      dir="rtl"
    >
      <div className="auth-background" />

      <section className="auth-card">

        <Link
          to="/"
          className="auth-back"
        >
          <ArrowLeft size={17} />
          برگشت
        </Link>

        <div className="auth-logo">
          <Gamepad2 size={30} />
        </div>

        <span className="auth-label">
          RTX GAME / LOGIN
        </span>

        <h1>
          دوباره خوش اومدی!
        </h1>

        <p className="auth-description">
          وارد اکانت RTX GAME شو و ادامه بده.
        </p>

        {error && (
          <div className="auth-error">
            {error}
          </div>
        )}

        <button
          type="button"
          className="google-button"
          onClick={handleGoogleLogin}
          disabled={
            loading || googleLoading
          }
        >
         <span className="google-g">
  G
</span>

          {googleLoading
            ? "داریم وصل می‌شیم..."
            : "ورود با گوگل"}
        </button>

        <div className="auth-divider">
          <span>یا با ایمیل وارد شو</span>
        </div>

        <form
          onSubmit={handleSubmit}
          className="auth-form"
        >

          <label>
            ایمیل
          </label>

          <div className="input-wrapper">

            <Mail size={18} />

            <input
              type="email"
              value={email}
              onChange={(event) =>
                setEmail(
                  event.target.value
                )
              }
              placeholder="example@email.com"
              autoComplete="email"
              disabled={loading}
            />

          </div>

          <label>
            رمز عبور
          </label>

          <div className="input-wrapper">

            <Lock size={18} />

            <input
              type={
                showPassword
                  ? "text"
                  : "password"
              }
              value={password}
              onChange={(event) =>
                setPassword(
                  event.target.value
                )
              }
              placeholder="رمز عبور"
              autoComplete="current-password"
              disabled={loading}
            />

            <button
              type="button"
              className="password-toggle"
              onClick={() =>
                setShowPassword(
                  !showPassword
                )
              }
              tabIndex="-1"
            >
              {showPassword ? (
                <EyeOff size={18} />
              ) : (
                <Eye size={18} />
              )}
            </button>

          </div>

          <button
            type="submit"
            className="auth-submit"
            disabled={loading}
          >
            {loading ? (
              <>
                <span className="auth-spinner" />
                داریم واردت می‌کنیم...
              </>
            ) : (
              <>
                ورود به RTX GAME
                <ArrowLeft size={18} />
              </>
            )}
          </button>

        </form>

        <div className="auth-footer">
          هنوز حساب نداری؟

          <Link to="/register">
            یه حساب بساز
          </Link>
        </div>

      </section>
    </main>
  );
}