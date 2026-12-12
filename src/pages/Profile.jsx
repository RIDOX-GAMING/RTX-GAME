import { useEffect, useState } from "react";
import {
  UserRound,
  Mail,
  Save,
  LogOut,
  RefreshCw,
  CheckCircle2,
  LoaderCircle,
} from "lucide-react";

import { supabase } from "../lib/supabase";
import "./Profile.css";

const AVATARS = [
  "https://api.dicebear.com/9.x/bottts/svg?seed=RTX-01",
  "https://api.dicebear.com/9.x/bottts/svg?seed=RTX-02",
  "https://api.dicebear.com/9.x/bottts/svg?seed=RTX-03",
  "https://api.dicebear.com/9.x/bottts/svg?seed=RTX-04",
  "https://api.dicebear.com/9.x/bottts/svg?seed=RTX-05",
  "https://api.dicebear.com/9.x/bottts/svg?seed=RTX-06",
  "https://api.dicebear.com/9.x/bottts/svg?seed=RTX-07",
  "https://api.dicebear.com/9.x/bottts/svg?seed=RTX-08",
];

function randomAvatar() {
  return AVATARS[
    Math.floor(
      Math.random() * AVATARS.length
    )
  ];
}

export default function Profile() {
  const [user, setUser] = useState(null);
  const [username, setUsername] = useState("");
  const [avatar, setAvatar] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    loadProfile();
  }, []);

  async function loadProfile() {
    setLoading(true);
    setError("");

    try {
      const {
        data: { user: currentUser },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) {
        throw userError;
      }

      if (!currentUser) {
        window.location.href = "/login";
        return;
      }

      setUser(currentUser);

      const { data: profile, error: profileError } =
        await supabase
          .from("profiles")
          .select(
            "id, username, avatar, avatar_url"
          )
          .eq("id", currentUser.id)
          .maybeSingle();

      if (profileError) {
        throw profileError;
      }

      if (profile) {
        setUsername(profile.username || "");

        setAvatar(
          profile.avatar_url ||
          profile.avatar ||
          randomAvatar()
        );
      } else {
        const newAvatar = randomAvatar();

        const telegramUsername =
          currentUser.user_metadata?.preferred_username ||
          currentUser.user_metadata?.username ||
          "";
        const safeTelegramUsername = String(telegramUsername)
          .toLowerCase()
          .replace(/[^a-z0-9_]/g, "")
          .slice(0, 20);
        const defaultUsername =
          (safeTelegramUsername.length >= 3 && safeTelegramUsername) ||
          currentUser.email?.split("@")[0] ||
          ("tg_" + currentUser.id.replace(/-/g, "").slice(0, 10));

        const { error: insertError } =
          await supabase
            .from("profiles")
            .insert({
              id: currentUser.id,
              username: defaultUsername,
              avatar: newAvatar,
              avatar_url: newAvatar,
            });

        if (insertError) {
          throw insertError;
        }

        setUsername(defaultUsername);
        setAvatar(newAvatar);
      }
    } catch (err) {
      console.error(
        "Profile loading error:",
        err
      );

      setError(
        "پروفایلت لود نشد؛ یه بار دیگه امتحان کن."
      );
    } finally {
      setLoading(false);
    }
  }

  function changeAvatar() {
    const newAvatar = randomAvatar();

    setAvatar(newAvatar);
    setSaved(false);
  }

  async function saveProfile(event) {
    event.preventDefault();

    if (!user || saving) {
      return;
    }

    const cleanUsername =
      username.trim();

    if (cleanUsername.length < 3) {
      setError(
        "اسم کاربریت باید حداقل ۳ کاراکتر داشته باشه."
      );
      return;
    }

    if (cleanUsername.length > 24) {
      setError(
        "اسم کاربریت نباید بیشتر از ۲۴ کاراکتر باشه."
      );
      return;
    }

    setSaving(true);
    setSaved(false);
    setError("");

    try {
      const { error: updateError } =
        await supabase
          .from("profiles")
          .update({
            username: cleanUsername,
            avatar: avatar,
            avatar_url: avatar,
            updated_at: new Date().toISOString(),
          })
          .eq("id", user.id);

      if (updateError) {
        throw updateError;
      }

      setUsername(cleanUsername);
      setSaved(true);

      setTimeout(() => {
        setSaved(false);
      }, 3000);
    } catch (err) {
      console.error(
        "Profile update error:",
        err
      );

      setError(
        "تغییرات ذخیره نشدن؛ دوباره امتحان کن."
      );
    } finally {
      setSaving(false);
    }
  }

  async function logout() {
    await supabase.auth.signOut();

    window.location.href = "/login";
  }

  if (loading) {
    return (
      <main
        className="profile-page"
        dir="rtl"
      >
        <div className="profile-loading">
          <LoaderCircle size={32} />

          <span>
            داریم پروفایلت رو میاریم...
          </span>
        </div>
      </main>
    );
  }

  return (
    <main
      className="profile-page"
      dir="rtl"
    >
      <div className="profile-glow profile-glow-one" />
      <div className="profile-glow profile-glow-two" />

      <section className="profile-card">

        <header className="profile-header">

          <div className="profile-header-icon">
            <UserRound size={25} />
          </div>

          <div>
            <span>RTX GAME</span>
            <h1>پروفایل تو</h1>
          </div>

        </header>

        <div className="profile-body">

          {/* Avatar */}

          <div className="profile-avatar-section">

            <div className="profile-avatar">

              {avatar ? (
                <img
                  src={avatar}
                  alt="Avatar"
                />
              ) : (
                <UserRound size={55} />
              )}

            </div>

            <button
              type="button"
              className="avatar-change-button"
              onClick={changeAvatar}
            >
              <RefreshCw size={15} />
              عوض کردن آواتار
            </button>

            <small>
              یه آواتار تصادفی برات انتخاب می‌شه
            </small>

          </div>

          {/* Form */}

          <form
            className="profile-form"
            onSubmit={saveProfile}
          >

            <div className="profile-field">

              <label>
                اسم کاربریت
              </label>

              <div className="profile-input">

                <UserRound size={17} />

                <input
                  type="text"
                  value={username}
                  onChange={(event) => {
                    setUsername(
                      event.target.value
                    );
                    setSaved(false);
                    setError("");
                  }}
                  maxLength={24}
                  placeholder="اسم کاربریت"
                  autoComplete="username"
                />

              </div>

            </div>

            <div className="profile-field">

              <label>
                ایمیل / روش ورود
              </label>

              <div className="profile-input disabled">

                <Mail size={17} />

                <input
                  type="text"
                  value={user?.email || (user?.app_metadata?.provider === "custom:telegram" ? "ورود با تلگرام" : "ایمیل ثبت نشده")}
                  disabled
                  readOnly
                />

              </div>

              <small>
                ایمیل از اطلاعات اکانتت میاد و اینجا قابل تغییر نیست.
              </small>

            </div>

            {error && (
              <div className="profile-error">
                {error}
              </div>
            )}

            {saved && (
              <div className="profile-success">
                <CheckCircle2 size={17} />
                پروفایلت ذخیره شد!
              </div>
            )}

            <button
              className="profile-save"
              type="submit"
              disabled={saving}
            >
              {saving ? (
                <>
                  <LoaderCircle className="profile-spin" />
                  داریم ذخیره می‌کنیم...
                </>
              ) : (
                <>
                  <Save size={18} />
                  ذخیره تغییرات
                </>
              )}
            </button>

          </form>

        </div>

        {/* Account */}

        <footer className="profile-footer">

          <button
            type="button"
            className="profile-logout"
            onClick={logout}
          >
            <LogOut size={17} />
            خروج از اکانت
          </button>

        </footer>

      </section>
    </main>
  );
}

