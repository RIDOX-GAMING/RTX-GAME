# مخزن فارسی‌سازهای RTX GAME MIX

فهرست اطلاعات فارسی‌سازها در `manifest.json` نگهداری می‌شود و سایت آن را مستقیم از GitHub Assets می‌خواند؛ برای اضافه‌کردن ترجمه جدید نیازی به ساخت جدول یا رکورد در Supabase نیست.

## افزودن فارسی‌ساز جدید

1. تصویر کاور را در همین پوشه با نامی کوتاه و یکتا قرار دهید؛ ترجیحاً WebP.
2. فایل ZIP را در `/public/downloads/` قرار دهید.
3. یک آیتم به آرایه `translations` در `manifest.json` اضافه کنید.
4. برای هر آیتم یک `slug` انگلیسی و یکتا انتخاب کنید؛ مسیر صفحه از روی آن ساخته می‌شود: `/farsisaz-ha/<slug>`.
5. فیلدهای `seoTitle`، `seoDescription`، `keywords`، `description`، `image`، `fileName`، `fileSizeBytes`، `sha256` و `downloadUrl` را دقیق وارد کنید.

## نمونه مسیرها

- تصویر: `/translations/example.webp`
- فایل: `/downloads/example.zip`
- Manifest: `/translations/manifest.json`

صفحه هر فارسی‌ساز، عنوان و توضیح یکتا، canonical، Open Graph، داده ساختاریافته و ورودی sitemap را به‌صورت خودکار دریافت می‌کند.
