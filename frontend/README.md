# Cobra MikroTik Manager — Standalone Next.js Frontend

هذا المجلد (`/frontend`) عبارة عن مشروع **Next.js 15 (App Router)** مستقل تماماً ومتصل مباشرة بالـ **NestJS REST API** الموجود في مجلد `/backend`.

---

## 1. تشغيل الباك إند أولاً (`/backend`)

```bash
cd backend
npm install
npm run start:dev
```
سيعمل السيرفر على: `http://localhost:4000/api`

---

## 2. تشغيل الفرونت إند (`/frontend`)

في تيرمينال آخر:

```bash
cd frontend
npm install
npm run dev
```

سيعمل الفرونت إند على:
- **URL:** `http://localhost:3001`

---

## 3. متغيرات البيئة (`.env.local`)

يقرأ المشروع عنوان الباك إند من المتغير:
```env
NEXT_PUBLIC_API_URL=http://localhost:4000/api
```
ويمكنك تعديله في `.env.local` في أي وقت إذا قمت برفع الباك إند على سيرفر أو منفذ مختلف.

---

## 4. صفحات Next.js App Router المربوطة بالـ API

- `/` — لوحة التحكم ومراقبة استهلاك خطوط الإنترنت المحلية
- `/sites` — المواقع والراوترات + سكربت `.rsc` + اختبار RouterOS API
- `/vouchers` — توليد وطباعة الكروت (A4 و 80mm QR) + تصدير CSV و `.rsc`
- `/profiles` — باقات السرعة والأسعار
- `/sessions` — الجلسات النشطة (حظر MAC / فصل المستخدم)
- `/finance` — المحاسبة وتوزيع الأرباح التلقائي
- `/portal` — مصمم صفحة دخول العملاء (`login.html`)
- `/settings` — صفحة إعدادات شركة كوبرا والنسخ الاحتياطي لقاعدة SQLite
