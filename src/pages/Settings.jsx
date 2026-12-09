import { useState } from "react";

import {
  ChevronDown,
  Gamepad2,
  Zap,
  Mouse,
  Monitor,
  Wrench,
  Headphones,
  Globe,
} from "lucide-react";

import "./Settings.css";

const games = [
  {
    id: "cs2",
    name: "Counter-Strike 2",
    short: "CS2",

    sections: [
      {
        title: "FPS رو بهتر کن",
        icon: <Zap size={19} />,

        text:
          "برای FPS پایدار توی Counter-Strike 2، اول سراغ گزینه‌های گرافیکی سنگین برو. کیفیت سایه‌ها، Ambient Occlusion و بعضی افکت‌ها می‌تونن روی فریم تأثیر بذارن. تنظیمات رو با توجه به قدرت سیستم و FPS دلخواهت بچین.",
      },

      {
        title: "تنظیم موس و سنس",
        icon: <Mouse size={19} />,

        text:
          "سنس مناسب به سبک بازیت بستگی داره. یه مقدار انتخاب کن و مدام عوضش نکن تا دستت بهش عادت کنه. تنظیمات موس ویندوز و بازی رو هم با هم هماهنگ نگه دار.",
      },

      {
        title: "گرافیک و تصویر",
        icon: <Monitor size={19} />,

        text:
          "رزولوشن، Aspect Ratio و حالت نمایش رو با مانیتورت هماهنگ کن. اگه بازی رقابتی می‌کنی، تنظیمی رو پیدا کن که هم تصویر واضحی بده، هم FPS ثابت و تأخیر کم.",
      },

      {
        title: "ViewModel و کنسول",
        icon: <Wrench size={20} />,

        text:
          "برای باز کردن کنسول، اول از تنظیمات بازی گزینه‌ی Enable Developer Console رو روشن کن. بعد با کلید ~ کنسول رو باز کن. دستورهای ViewModel رو جداگانه امتحان کن تا ببینی کدوم زاویه رو بیشتر می‌پسندی.",
      },

      {
        title: "Launch Options",
        icon: <Wrench size={19} />,

        text:
          "از توی Steam روی Counter-Strike 2 راست‌کلیک کن، Properties رو بزن و برو سراغ Launch Options. فقط دستورهایی رو وارد کن که کاربردشون رو می‌دونی؛ گزینه‌های اشتباه یا قدیمی لزوماً FPS رو بهتر نمی‌کنن.",
      },

      {
        title: "صدای بازی",
        icon: <Headphones size={19} />,

        text:
          "توی بازی رقابتی باید صداهای مهم محیط رو واضح بشنوی. موزیک و صداهای اضافی رو کم کن تا حواست به صدای قدم‌ها و اتفاق‌های بازی باشه.",
      },

      {
        title: "وضعیت اینترنت",
        icon: <Globe size={19} />,

        text:
          "برای اتصال بهتر، اینترنتی با نوسان کمتر داشته باش. موقع بازی دانلود و آپلود سنگین رو ببند. عوض کردن DNS هم همیشه Ping رو پایین نمیاره.",
      },

      {
        title: "سبک‌تر کردن سیستم",
        icon: <Wrench size={19} />,

        text:
          "قبل از بازی برنامه‌های اضافی رو ببند و درایور کارت گرافیکت رو به‌روز نگه دار. برنامه‌هایی که CPU، RAM یا GPU زیادی مصرف می‌کنن رو هم موقع بازی ببند.",
      },
    ],
  },

  {
    id: "r6",
    name: "Rainbow Six Siege",
    short: "R6",

    sections: [
      {
        title: "FPS رو بهتر کن",
        icon: <Zap size={19} />,

        text:
          "اگه FPS بالا و ثابت می‌خوای، اول کیفیت سایه‌ها، Reflection و افکت‌های سنگین رو بررسی کن. تنظیمات رو با توجه به قدرت سیستمت انتخاب کن.",
      },

      {
        title: "تنظیم موس و سنس",
        icon: <Mouse size={19} />,

        text:
          "سنس کاملاً سلیقه‌ایه؛ یه مقدار ثابت انتخاب کن و با تمرین بهش عادت کن.",
      },

      {
        title: "گرافیک و تصویر",
        icon: <Monitor size={19} />,

        text:
          "رزولوشن و کیفیت تصویر رو با مانیتور و قدرت سیستمت هماهنگ کن؛ تصویر واضح و FPS ثابت از همه مهم‌تره.",
      },

      {
        title: "صدای بازی",
        icon: <Headphones size={19} />,

        text:
          "صدای بازی رو طوری بچین که جهت صداها رو راحت‌تر تشخیص بدی. موزیک و صداهای اضافی رو کمتر کن تا صداهای مهم واضح‌تر شنیده بشن.",
      },

      {
        title: "سبک‌تر کردن بازی",
        icon: <Wrench size={19} />,

        text:
          "قبل از اجرای بازی برنامه‌های اضافی رو ببند تا سیستم منابع کافی برای خود بازی داشته باشه.",
      },
    ],
  },

  {
    id: "phasmophobia",
    name: "Phasmophobia",
    short: "PHASMOPHOBIA",

    sections: [
      {
        title: "گرافیک بازی",
        icon: <Monitor size={19} />,

        text:
          "اگه FPS افت کرد، اول Shadow و گزینه‌های سنگین رو پایین بیار. بعد تنظیمات رو یکی‌یکی عوض کن تا هم تصویر خوب بمونه، هم فریم روون‌تر بشه.",
      },

      {
        title: "صدای بازی",
        icon: <Headphones size={19} />,

        text:
          "صدای محیط و اتفاق‌های مهم بازی رو واضح نگه دار. موزیک و صداهای غیرضروری رو هم اون‌قدر کم کن که مزاحمت نشن.",
      },

      {
        title: "سبک‌تر کردن بازی",
        icon: <Wrench size={19} />,

        text:
          "قبل از اجرای بازی برنامه‌های اضافی رو ببند تا منابع بیشتری برای خود بازی بمونه.",
      },
    ],
  },

  {
    id: "rust",
    name: "Rust",
    short: "RUST",

    sections: [
      {
        title: "FPS رو بهتر کن",
        icon: <Zap size={19} />,

        text:
          "Rust گاهی حسابی از سیستم کار می‌کشه. تنظیمات گرافیکی رو با توجه به FPS دلخواهت بچین و اگه لازم شد گزینه‌های سنگین رو پایین بیار.",
      },

      {
        title: "گرافیک بازی",
        icon: <Monitor size={19} />,

        text:
          "Shadow، Draw Distance و افکت‌های سنگین روی FPS اثر دارن. اگه فریم افت کرد، اول همین گزینه‌ها رو بررسی کن.",
      },

      {
        title: "وضعیت اینترنت",
        icon: <Globe size={19} />,

        text:
          "برای Rust اتصال کم‌نوسان خیلی مهمه. موقع بازی دانلود سنگین و کارهایی که اینترنت زیادی مصرف می‌کنن رو متوقف کن.",
      },

      {
        title: "سبک‌تر کردن بازی",
        icon: <Wrench size={19} />,

        text:
          "برنامه‌های اضافه رو ببند و مطمئن شو فضای خالی و منابع کافی برای بازی داری.",
      },
    ],
  },
];

function SettingItem({
  section,
  isOpen,
  onClick,
}) {
  return (
    <div
      className={`setting-item ${
        isOpen ? "open" : ""
      }`}
    >
      <button
        type="button"
        className="setting-header"
        onClick={onClick}
        aria-expanded={isOpen}
      >
        <span className="setting-icon">
          {section.icon}
        </span>

        <span className="setting-title">
          {section.title}
        </span>

        <ChevronDown
          size={19}
          className="setting-chevron"
        />
      </button>

      <div className="setting-content">
        <div className="setting-content-inner">
          {section.text}
        </div>
      </div>
    </div>
  );
}

export default function Settings() {
  const [selectedGame, setSelectedGame] =
    useState(games[0]);

  const [openIndex, setOpenIndex] =
    useState(null);

  function selectGame(game) {
    setSelectedGame(game);
    setOpenIndex(null);
  }

  function toggleSection(index) {
    setOpenIndex((current) =>
      current === index
        ? null
        : index
    );
  }

  return (
    <main
      className="settings-page"
      dir="rtl"
    >
      <div className="settings-background" />

      <section className="settings-hero">

        <div className="settings-hero-icon">
          <Gamepad2 size={34} />
        </div>

        <span className="settings-label">
          RTX GAME / SETTINGS
        </span>

        <h1>
          بازی مورد نظرت رو انتخاب کن
        </h1>

        <p>
          بازی رو انتخاب کن و
          نکته‌ها و تنظیمات کاربردیش رو ببین.
        </p>

      </section>

      <section className="games-selector">

        {games.map((game) => (
          <button
            key={game.id}
            type="button"
            className={`game-selector ${
              selectedGame.id === game.id
                ? "active"
                : ""
            }`}
            onClick={() =>
              selectGame(game)
            }
          >
            <Gamepad2 size={18} />

            <span>
              {game.name}
            </span>
          </button>
        ))}

      </section>

      <section className="settings-content">

        <div className="selected-game">

          <div className="selected-game-icon">
            <Gamepad2 size={25} />
          </div>

          <div>
            <span>
              GAME SETTINGS
            </span>

            <h2>
              {selectedGame.name}
            </h2>
          </div>

        </div>

        <div className="settings-list">

          {selectedGame.sections.map(
            (section, index) => (
              <SettingItem
                key={`${selectedGame.id}-${index}`}
                section={section}
                isOpen={
                  openIndex === index
                }
                onClick={() =>
                  toggleSection(index)
                }
              />
            )
          )}

        </div>

      </section>
    </main>
  );
}