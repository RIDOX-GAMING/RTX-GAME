# راهنمای اعمال ارتقای RTX GAME

این بسته فقط فایل‌های تغییرکرده/جدید را دارد؛ آن را داخل ریشه پروژه `rtx-game` استخراج کن و اجازه بده فایل‌ها در مسیرهای متناظر جایگزین شوند. فایل‌های `.env` و `.env.production` داخل بسته نیستند و نباید حذف شوند.

## تغییرها

- منوی افقی به Sidebar شیشه‌ای عمودی در سمت چپ تبدیل شده؛ در موبایل به نوار پایین تبدیل می‌شود.
- لینک «هم‌تیمی‌یاب» در Sidebar و Home فقط به سایت مستقل خودت می‌رود: `https://origin-core.github.io/MyMiXO6/`؛ هیچ پروژه یا دیتابیس MyMiXO6 داخل RTX کپی نشده است.
- Home چیدمان جدید با رندر سه‌بعدی اختصاصی و کارت‌های شیشه‌ای دارد.
- Chat فقط از نظر UI بازطراحی شده؛ منطق فعلی پیام‌ها و Supabase آن تغییر نکرده است.
- DNS برای هر چهار IP دکمه تست مستقل دارد. Worker با DNS-over-TCP روی پورت 53 پنج درخواست می‌فرستد و میانگین RTT و Jitter را از Edge کلادفلر گزارش می‌کند. این Ping از کامپیوتر کاربر یا ICMP نیست.
- `src/worker.js` و `wrangler.jsonc` مسیر API تست DNS را به Worker اضافه می‌کنند و فایل‌های استاتیک را از binding به نام `ASSETS` تحویل می‌دهند.
- فایل `supabase/weekly-chat-reset.sql` فقط برای تنظیم ریست هفتگی چت است و خودکار اجرا نشده است.

## فایل‌های داخل بسته

- `src/App.jsx`
- `src/App.css`
- `src/theme.css` (جدید)
- `src/pages/Home.jsx`
- `src/pages/Home.css`
- `src/pages/Chat.css`
- `src/pages/DNS.jsx`
- `src/pages/DNS.css`
- `src/worker.js` (جدید)
- `wrangler.jsonc`
- `public/images/rtx-core-hero.webp` (جدید)
- `supabase/weekly-chat-reset.sql` (اختیاری؛ باید دستی اجرا شود)

## قبل از انتشار

1. از پروژه یک کپی پشتیبان بگیر.
2. فایل‌ها را در مسیرهای بالا جایگزین کن.
3. در CMD داخل پوشه پروژه اجرا کن:

   ```bat
   npm run build
   ```

4. اگر Build موفق شد، Worker را منتشر کن:

   ```bat
   npx wrangler deploy
   ```

5. بعد از انتشار، صفحه DNS را باز کن و هر چهار آدرس را جداگانه تست کن. اگر تست TCP/53 برای یک resolver در سمت آن سرور غیرفعال باشد، آن آدرس خطای اتصال می‌دهد؛ این الزاماً به معنی ازکارافتادن UDP/53 نیست.

## ریست هفتگی چت

هیچ تغییری در Supabase انجام نشده است. ابتدا در SQL Editor بررسی کن که `pg_cron` فعال باشد:

```sql
select extname from pg_extension where extname = 'pg_cron';
```

سپس محتوای `supabase/weekly-chat-reset.sql` را دستی اجرا کن. این Job هر یکشنبه ساعت 03:00 UTC تمام ردیف‌های جدول موجود `public.messages` را پاک می‌کند. جدول تازه‌ای ساخته نمی‌شود. اگر قبلاً Job روزانه با نام `rtx-game-daily-chat-cleanup` ساخته‌ای، اسکریپت آن را غیرفعال می‌کند تا با ریست هفتگی تداخل نداشته باشد.

برای بررسی Job:

```sql
select jobid, jobname, schedule, active
from cron.job
where jobname = 'rtx-game-weekly-chat-reset';
```

ریست هفتگی برگشت‌پذیر نیست؛ فقط وقتی اجرا کن که مطمئنی پیام‌های چت باید هر هفته حذف شوند.
