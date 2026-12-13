<div align="center">

# RTX GAME

### پورتال گیمینگ فارسی؛ فارسی‌ساز، راهنمای PC و کامیونیتی

[![ورود به RTX GAME](https://img.shields.io/badge/RTX_GAME-ورود_به_پورتال-bb343b?style=for-the-badge)](https://rtx-game.rtx-game.workers.dev/)
[![مخزن فارسی‌سازها](https://img.shields.io/badge/Persian_Patches-آرشیو_RTX_GAME-9a7548?style=for-the-badge)](https://rtx-game.rtx-game.workers.dev/farsisaz-ha)
[![Farsi-Origin](https://img.shields.io/badge/Farsi--Origin-آرشیو_مرتبط-397e9c?style=for-the-badge)](https://origin-core.github.io/Farsi-Origin/)
[![Telegram](https://img.shields.io/badge/Telegram-RTX_GAME-229ED9?style=for-the-badge&logo=telegram&logoColor=white)](https://t.me/RTX_GAME_ir)

**RTX GAME** یک پورتال فارسی برای گیمرهای PC است؛ جایی برای دسترسی به فارسی‌ساز بازی‌ها، نکته‌ها و تنظیمات گیمینگ، بررسی پاسخ DNS و بخش‌های کامیونیتی.

</div>

---

## لینک‌های اصلی

| بخش | آدرس | توضیح |
|---|---|---|
| پورتال اصلی RTX GAME | [ورود به سایت](https://rtx-game.rtx-game.workers.dev/) | صفحه اصلی و دسترسی به ماژول‌های سایت |
| مخزن فارسی‌سازهای RTX GAME | [مشاهده آرشیو](https://rtx-game.rtx-game.workers.dev/farsisaz-ha) | فهرست فارسی‌سازها با صفحه اختصاصی، مشخصات و دانلود |
| Farsi-Origin | [مشاهده آرشیو مرتبط](https://origin-core.github.io/Farsi-Origin/) | آرشیو مستقل و مرتبط فارسی‌سازی بازی‌ها |
| راهنمای تنظیمات بازی | [تنظیمات PC](https://rtx-game.rtx-game.workers.dev/settings) | راهنماهای CS2، Rainbow Six Siege، Phasmophobia و Rust |
| آزمایشگاه شبکه | [تست DNS](https://rtx-game.rtx-game.workers.dev/dns) | بررسی پاسخ‌گویی سایت و آزمون DNS |
| کانال رسمی | [تلگرام RTX GAME](https://t.me/RTX_GAME_ir) | خبرها و اطلاعیه‌های پروژه |
| هم‌تیمی‌یاب | [پیدا کردن هم‌تیمی](https://origin-core.github.io/MyMiXO6/) | سرویس جداگانه برای پیدا کردن بازیکن |

## امکانات پروژه

### مخزن فارسی‌ساز بازی‌ها
- فهرست جست‌وجوپذیر فارسی‌سازهای منتشرشده برای Windows / PC.
- صفحه اختصاصی برای هر بازی با نام اصلی و فارسی، تصویر، توضیحات، نسخه هدف و راهنمای نصب.
- نمایش نام فایل، حجم و هش SHA-256 برای کمک به بررسی فایل دریافت‌شده.
- نگهداری متن، مشخصات و کاور در GitHub و فایل‌های حجیم دانلود در Supabase Storage.
- لینک‌دهی به آرشیو مرتبط Farsi-Origin.

### ابزارها و راهنماهای گیمینگ
- راهنمای تنظیمات و نکته‌های بازی برای Counter-Strike 2، Rainbow Six Siege، Phasmophobia و Rust.
- تست پاسخ‌گویی سایت و بررسی زمان پاسخ DNS از مسیر Edge کلادفلر.
- توضیح محدودیت اندازه‌گیری‌ها؛ نتیجه تست DNS معادل پینگ بازی یا تضمین کاهش تأخیر نیست.

### امکانات کامیونیتی
- حساب کاربری و پروفایل.
- چت و بخش‌های تعاملی سایت.
- دسترسی به کانال اطلاع‌رسانی و سرویس هم‌تیمی‌یاب.
- بخش دریافت هفتگی که سهمیه آن با منطق سمت سرور و RPC موجود در Supabase کنترل می‌شود.

## معماری و فناوری‌ها

RTX GAME برای میزبانی به سرور شخصی یا VPS نیاز ندارد. نسخه عمومی سایت روی Cloudflare اجرا می‌شود و سرویس‌های داده و حساب کاربری از Supabase استفاده می‌کنند.

| لایه | فناوری | مسئولیت |
|---|---|---|
| رابط کاربری | React 19 | صفحات، اجزای تعاملی و تجربه کاربری |
| ابزار ساخت | Vite 8 | توسعه محلی و ساخت خروجی Production |
| مسیریابی | React Router | مسیرهای عمومی و صفحات داخلی |
| استایل و حرکت | CSS و Framer Motion | طراحی واکنش‌گرا و انیمیشن |
| میزبانی و Edge | Cloudflare Workers + Assets | ارائه سایت، مسیرهای عمومی، SEO سمت سرور و API تست DNS |
| احراز هویت و داده | Supabase | حساب کاربری، پروفایل و داده‌های موردنیاز |
| فضای فایل | Supabase Storage | میزبانی ZIPها و فایل‌های دانلود |
| مخزن محتوا | GitHub | کد، manifest فارسی‌سازها، تصاویر و مستندات |

### جریان محتوای فارسی‌سازها

1. اطلاعات هر فارسی‌ساز در `public/translations/manifest.json` ثبت می‌شود.
2. کاور و فایل‌های متنی همراه پروژه در مسیر `public/translations/` قرار می‌گیرند.
3. فایل‌های ZIP حجیم در باکت عمومی و کنترل‌شده‌ی دانلود Supabase Storage قرار می‌گیرند.
4. صفحه آرشیو و صفحه جزئیات با استفاده از همان manifest ساخته می‌شوند؛ بنابراین نام، تصویر، نسخه و لینک دانلود از یک رکورد واحد می‌آیند.
5. Cloudflare Worker اطلاعات صفحه، عنوان، توضیحات، canonical، داده ساختاریافته و HTML اولیه قابل‌خزش را تولید می‌کند.

**نکته برای نگهداری:** هنگام افزودن فارسی‌ساز، فیلدهای `slug`، `image` و `downloadUrl` را دقیق و هماهنگ نگه دار. برای هر فایل جدید، حجم و SHA-256 واقعی همان فایل را ثبت کن؛ مقدار حدسی وارد نکن.

## ساختار پوشه‌ها

```text
RTX-GAME/
├── public/
│   ├── robots.txt
│   ├── sitemap.xml
│   └── translations/
│       ├── manifest.json
│       └── ...
├── src/
│   ├── components/
│   ├── hooks/
│   ├── lib/
│   ├── pages/
│   │   ├── Home.jsx
│   │   ├── Translations.jsx
│   │   ├── TranslationDetails.jsx
│   │   ├── DNS.jsx
│   │   ├── Settings.jsx
│   │   └── ...
│   ├── services/
│   ├── App.jsx
│   └── worker.js
├── index.html
├── package.json
└── README.md
```

## راه‌اندازی محیط توسعه

### پیش‌نیازها
- Node.js نسخه 24 یا جدیدتر
- npm
- دسترسی به مخزن GitHub

### نصب و اجرا

```bash
git clone https://github.com/RIDOX-GAMING/RTX-GAME.git
cd RTX-GAME
npm ci
npm run dev
```

Vite نشانی محیط توسعه را در ترمینال نمایش می‌دهد؛ معمولاً:

```text
http://localhost:5173/
```

### متغیرهای محیطی

در ریشه پروژه یک فایل محلی با نام `.env.local` بساز و مقادیر پروژه خودت را وارد کن:

```env
VITE_SUPABASE_URL=YOUR_SUPABASE_PROJECT_URL
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

این دو مقدار باید از تنظیمات همان پروژه Supabase گرفته شوند. فایل `.env.local` و هر نوع کلید محرمانه را در GitHub منتشر نکن. **کلید `service_role` یا Secret Key هرگز نباید داخل کد سمت مرورگر یا متغیرهای `VITE_*` قرار بگیرد.**

## فرمان‌های مفید

| فرمان | کاربرد |
|---|---|
| `npm run dev` | اجرای محیط توسعه |
| `npm run build` | ساخت خروجی Production |
| `npm run lint` | بررسی کد با Oxlint |
| `npm run preview` | ساخت و اجرای پیش‌نمایش محلی Worker |
| `npm run deploy` | ساخت و انتشار دستی Worker؛ فقط برای شرایطی که روند عادی انتشار لازم نباشد |

## روند انتشار

روند اصلی انتشار به GitHub و Cloudflare متصل است:

- تغییرات روی شاخه feature به ساخت Preview غیر Production منتهی می‌شوند.
- پس از بررسی و ادغام Pull Request در `main`، Cloudflare نسخه Production را می‌سازد و منتشر می‌کند.
- قبل از ادغام، Build و مسیرهای تغییرکرده را بررسی کن.
- تغییرات دیتابیس، RLS، سهمیه‌ها و منطق RPC را از تغییرات ظاهری جدا نگه دار.

## اصول SEO و ایندکس

بخش عمومی پروژه برای خزش و فهم بهتر موتورهای جست‌وجو آماده شده است:

- عنوان، توضیحات و canonical یکتا برای مسیرهای عمومی.
- HTML اولیه سمت Worker برای صفحه اصلی، آرشیو، راهنمای DNS، تنظیمات و جزئیات فارسی‌سازها.
- داده ساختاریافته‌ی WebSite، Organization، CollectionPage، WebPage، BreadcrumbList و اطلاعات دانلود متناسب با محتوا.
- `robots.txt` و نقشه سایت در `/sitemap.xml`؛ نقشه سایت به‌صورت پویا از manifest، صفحه‌های منتشرشده و کاورها ساخته می‌شود.
- فایل تکمیلی `/llms.txt` نقشه‌ای خلاصه از صفحات عمومی و ساختار محتوای پروژه برای ابزارهای هوش مصنوعی فراهم می‌کند؛ جایگزین Search Console یا sitemap نیست.
- لینک‌های داخلی قابل‌خزش، متن جایگزین تصویر و پیوند بین آرشیو RTX GAME و Farsi-Origin.

### ثبت و بررسی در Google Search Console

پس از انتشار نسخه جدید:

1. مالکیت Property مربوط به `https://rtx-game.rtx-game.workers.dev/` را در Google Search Console تأیید کن.
2. از بخش **Sitemaps** آدرس `https://rtx-game.rtx-game.workers.dev/sitemap.xml` را ثبت کن.
3. با **URL Inspection** صفحه اصلی، آرشیو و صفحات جزئیات فارسی‌سازهای منتشرشده را بررسی کن.
4. در صورت واجد شرایط بودن، برای URLهای مهم درخواست **Request Indexing** بفرست.
5. گزارش Page Indexing و Core Web Vitals را در طول زمان بررسی کن.

ثبت نقشه سایت یا درخواست ایندکس، تضمین نمایش فوری در نتایج Google نیست؛ تصمیم نهایی درباره خزش، ایندکس و رتبه با موتور جست‌وجو است.

## نکات امنیت و نگهداری

- سیاست‌های RLS در Supabase را مطابق دسترسی هر جدول حفظ کن.
- هیچ Secret، رمز عبور، SMTP password یا کلید مدیریتی را در کد عمومی قرار نده.
- سهمیه دریافت هفتگی باید از مسیر RPC موجود `claim_weekly_config` کنترل شود؛ محدودیت صرفاً سمت React قابل اتکا نیست.
- قبل از انتشار فایل دانلود جدید، هش SHA-256، حجم و سازگاری نسخه را از خود فایل بررسی کن.
- در صورت دریافت هشدار امنیتی سیستم‌عامل، آن را نادیده نگیر.
- هنگام تغییر Worker یا مسیرهای عمومی، sitemap، canonical و پاسخ 404 صفحه‌های ناموجود را دوباره بررسی کن.

## لینک‌های فنی

- [React](https://react.dev/)
- [Vite](https://vite.dev/)
- [Cloudflare Workers](https://developers.cloudflare.com/workers/)
- [Supabase Docs](https://supabase.com/docs)
- [Google Search Central](https://developers.google.com/search/docs)
- [Google Search Console](https://search.google.com/search-console)
- [مخزن GitHub پروژه](https://github.com/RIDOX-GAMING/RTX-GAME)

---

<div align="center">

**RTX GAME — بازی، ابزار و کامیونیتی در یک پورتال فارسی**

[ورود به سایت](https://rtx-game.rtx-game.workers.dev/) · [آرشیو فارسی‌سازها](https://rtx-game.rtx-game.workers.dev/farsisaz-ha) · [Farsi-Origin](https://origin-core.github.io/Farsi-Origin/)

</div>
