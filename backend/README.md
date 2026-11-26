# Cobra MikroTik Manager — Standalone NestJS Backend

هذا المجلد (`/backend`) عبارة عن مشروع **NestJS** مستقل تماماً لتشغيل الـ REST API الخاص بمنصة **كوبرا (Cobra Networks)** لإدارة راوترات **MikroTik Hotspot** في الكافيهات والنوادي، مع قاعدة بيانات **SQLite محلية حقيقية** (`data/cobra.db`).

---

## 1. المتطلبات والتشغيل المستقل (Standalone)

تأكد من تثبيت **Node.js (v18+)** على جهازك، ثم افتح التيرمينال داخل مجلد `backend`:

```bash
cd backend
npm install
```

(اختياري) انسخ ملف البيئة:
```bash
cp .env.example .env
```

شغّل السيرفر في وضع التطوير:
```bash
npm run start:dev
```

أو قم ببناء وتشغيل نسخة الإنتاج:
```bash
npm run build
npm run start:prod
```

بعد التشغيل ستظهر لك الروابط التالية:
- **Base API URL:** `http://localhost:4000/api`
- **Swagger UI (توثيق وتجربة فورية من المتصفح):** `http://localhost:4000/docs`

---

## 2. التجربة على Postman

1. افتح برنامج **Postman**.
2. اضغط **Import** واختر الملف:
   `backend/Cobra-MikroTik-API.postman_collection.json`
3. تأكد أن المتغير `baseUrl` قيمته `http://localhost:4000/api`.
4. ابدأ بتجربة `1. System & Health -> Health Check` ثم باقي المجلدات:
   - `Sites & Routers` (إضافة/تعديل/حذف وفحص راوتر عبر TCP API Port)
   - `Profiles` (الباقات والسرعات والأسعار)
   - `Vouchers & Batches` (توليد دفعات كروت حقيقية وتخزينها في SQLite)
   - `Active Sessions` (متابعة الجلسات، حظر MAC، وطرد المستخدم)
   - `Financial Settlements` (التسويات وحساب نسبة المكان ونسبة كوبرا تلقائياً)
   - `Captive Portals` (تخصيص صفحة الدخول لكل كافيه/نادي)
   - `Company Settings` (إعدادات شركة كوبرا)

---

## 3. قاعدة البيانات المحلية (SQLite)

- المسار الفعلي لقاعدة البيانات: `backend/data/cobra.db`
- يتم إنشاؤها تلقائياً من `sql/schema.sql` و `sql/seed.sql` إذا لم تكن موجودة.
- جميع العمليات (`POST` / `PATCH` / `PUT` / `DELETE`) تحفظ التعديلات مباشرة داخل ملف `cobra.db` على القرص المحلي.
- يمكنك أيضاً تحميل نسخة احتياطية `.db` عبر: `GET /api/backup/sqlite` أو JSON عبر `GET /api/backup`.
