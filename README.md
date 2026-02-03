# Good Kids VIP — FINAL (GitHub Pages + GAS) ✅

## ✅ تم حل مشكلة "Failed to fetch"
المشكلة سببها CORS عند استخدام `fetch` من GitHub Pages إلى Google Apps Script.

الحل في هذه النسخة:
- استخدام **JSONP** (script tag) بدلاً من fetch
- وتعديل `Code.gs` ليدعم `callback=...`

## روابط التواصل
تم إضافة أيقونات SVG VIP وروابط:
- Facebook
- Telegram

## الملفات
- `web/index.html`
- `web/config.js` (فيه API_BASE + روابط السوشيال)
- `gas/Code.gs` (يدعم JSONP)

## نشر Google Apps Script
Deploy → New deployment → Web app
- Execute as: Me
- Who has access: Anyone
