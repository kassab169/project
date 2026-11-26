INSERT OR IGNORE INTO settings (id, company_name, english_name, phone, currency, default_share_percent, dns_portal)
VALUES (1, 'كوبرا للشبكات والحلول الذكية', 'Cobra Networks', '01009402280', 'ج.م', 50, 'cobra.wifi');

INSERT OR IGNORE INTO sites (
  id, name, type, city, router_model, host_ip, api_port, username, hotspot_domain, ssid,
  status, cpu_load, memory_usage, uptime, active_users, max_users, rx_mbps, tx_mbps,
  wan_limit_mbps, isp_provider, wan_interface, tunnel_type, venue_share_percent,
  contact_name, contact_phone, last_sync_at
) VALUES
(
  'site-verona', 'كافيه فيرونا لاونج', 'cafe', 'المعادي — القاهرة', 'RB4011iGS+RM',
  '10.88.10.2', 8728, 'cobra_admin', 'cobra.wifi', 'Verona_Cobra_WiFi',
  'online', 18, 34, '14 يوم · 06:22:10', 47, 180, 68.4, 14.2, 100,
  'WE VDSL 100M (خط المكان المحلي)', 'ether1-WAN', 'WireGuard (إدارة فقط)', 50,
  'أحمد الشناوي', '01015428890', '2026-11-20T11:00:00.000Z'
),
(
  'site-elite-club', 'نادي النخبة الرياضي', 'club', 'الشيخ زايد — الجيزة', 'CCR2004-16G-2S+',
  '10.88.20.2', 8728, 'cobra_admin', 'elite.cobra.wifi', 'EliteClub_5G_Hotspot',
  'online', 27, 42, '29 يوم · 18:10:45', 112, 450, 148.6, 31.8, 200,
  'Vodafone Fiber 200M (خط النادي المحلي)', 'sfp-sfpplus1-WAN', 'WireGuard (إدارة فقط)', 45,
  'كابتن طارق المنصور', '01129803341', '2026-11-20T11:00:00.000Z'
),
(
  'site-saraya', 'لاونج السرايا VIP', 'lounge', 'مدينة نصر — القاهرة', 'hAP ax³',
  '10.88.30.2', 8728, 'cobra_admin', 'saraya.cobra.wifi', 'Saraya_Lounge_Net',
  'warning', 64, 71, '4 أيام · 11:05:19', 58, 90, 74.1, 16.5, 80,
  'Orange VDSL 80M + 4G Backup', 'ether1-WAN', 'MikroTik Cloud DDNS', 55,
  'محمود عبد الفتاح', '01287412209', '2026-11-20T11:00:00.000Z'
),
(
  'site-peak-club', 'نادي القمة والسبا', 'club', 'التجمع الخامس', 'RB3011UiAS-RM',
  '10.88.40.2', 8728, 'cobra_admin', 'peak.cobra.wifi', 'Peak_Members_WiFi',
  'online', 14, 29, '19 يوم · 03:48:02', 39, 220, 52.3, 11.4, 150,
  'Etisalat Fiber 150M (خط النادي المحلي)', 'ether1-WAN', 'WireGuard (إدارة فقط)', 50,
  'د. سيف الدين حسان', '01093341177', '2026-11-20T11:00:00.000Z'
);

INSERT OR IGNORE INTO profiles (
  id, name, router_profile_code, price, validity_label, uptime_limit, data_limit_mb,
  rate_limit, burst_limit, shared_users, mac_cookie_timeout, description
) VALUES
('prof-1h', 'باقة الساعة السريعة', 'Cobra-1H-6M', 10, 'ساعة واحدة', '01:00:00', 1500, '6M/2M', '10M/3M', 1, '2h', 'مناسبة لرواد الكافيهات السريعة وتصفح السوشيال ميديا.'),
('prof-3h', 'باقة السهرة 3 ساعات', 'Cobra-3H-10M', 20, '3 ساعات', '03:00:00', 4096, '10M/3M', '14M/4M', 1, '6h', 'الأكثر مبيعاً للمباريات وجلسات الأصدقاء والعمل عن بُعد.'),
('prof-day', 'اليوم الكامل VIP', 'Cobra-24H-18M', 40, '24 ساعة', '1d 00:00:00', 12288, '18M/5M', '25M/8M', 2, '1d', 'سرعة فائقة مع سماحية جهازين في نفس الوقت للعمل والبث.'),
('prof-week', 'اشتراك النادي الأسبوعي', 'Cobra-7D-15M', 140, '7 أيام', '7d 00:00:00', 35840, '15M/4M', '22M/6M', 2, '7d', 'مصممة لأعضاء النوادي الرياضية واللاجئين الدائمين للاونج.'),
('prof-staff', 'باقة إدارة المكان', 'Cobra-Staff-30M', 0, 'غير محدودة', '30d 00:00:00', 0, '30M/10M', '40M/15M', 5, '30d', 'مخصصة لأنظمة الكاشير ومديري الكافيه والنادي بدون خصم.');

INSERT OR IGNORE INTO batches (id, name, site_id, profile_id, quantity, prefix, code_length, char_mode, created_at, total_value) VALUES
('batch-101', 'دفعة افتتاح فيرونا — نوفمبر', 'site-verona', 'prof-3h', 8, 'VER', 6, 'numeric', '2026-11-19T11:00:00.000Z', 160),
('batch-102', 'كروت نادي النخبة الأسبوعية', 'site-elite-club', 'prof-week', 5, 'ELT', 6, 'alphanumeric', '2026-11-19T23:00:00.000Z', 700),
('batch-103', 'سهرة السرايا VIP', 'site-saraya', 'prof-day', 5, 'SRY', 6, 'numeric', '2026-11-20T08:00:00.000Z', 200);

INSERT OR IGNORE INTO vouchers (id, code, pin, site_id, profile_id, batch_id, status, created_at, activated_at, used_bytes, mac_address, price) VALUES
('v-1', 'VER482910', '482910', 'site-verona', 'prof-3h', 'batch-101', 'active', '2026-11-19T11:00:00.000Z', '2026-11-20T09:45:00.000Z', 882900992, 'A4:83:E7:21:9B:04', 20),
('v-2', 'VER910344', '910344', 'site-verona', 'prof-3h', 'batch-101', 'active', '2026-11-19T11:00:00.000Z', '2026-11-20T10:18:00.000Z', 429916160, '7C:50:49:11:3A:88', 20),
('v-3', 'VER118205', '118205', 'site-verona', 'prof-3h', 'batch-101', 'expired', '2026-11-19T11:00:00.000Z', '2026-11-20T05:40:00.000Z', 2254438400, 'D8:BB:C1:44:7E:12', 20),
('v-4', 'VER672109', '672109', 'site-verona', 'prof-3h', 'batch-101', 'unused', '2026-11-19T11:00:00.000Z', NULL, 0, NULL, 20),
('v-5', 'VER554821', '554821', 'site-verona', 'prof-3h', 'batch-101', 'unused', '2026-11-19T11:00:00.000Z', NULL, 0, NULL, 20),
('v-6', 'VER309182', '309182', 'site-verona', 'prof-3h', 'batch-101', 'unused', '2026-11-19T11:00:00.000Z', NULL, 0, NULL, 20),
('v-7', 'VER774120', '774120', 'site-verona', 'prof-3h', 'batch-101', 'expired', '2026-11-19T11:00:00.000Z', '2026-11-20T00:50:00.000Z', 1929379840, 'F4:F5:D8:90:12:4C', 20),
('v-8', 'VER882411', '882411', 'site-verona', 'prof-3h', 'batch-101', 'unused', '2026-11-19T11:00:00.000Z', NULL, 0, NULL, 20),
('v-9', 'ELT8K29M', '8K29M1', 'site-elite-club', 'prof-week', 'batch-102', 'active', '2026-11-19T23:00:00.000Z', '2026-11-20T02:30:00.000Z', 6731857920, '3C:22:FB:89:0A:51', 140),
('v-10', 'ELT4P71X', '4P71X2', 'site-elite-club', 'prof-week', 'batch-102', 'active', '2026-11-19T23:00:00.000Z', '2026-11-20T03:50:00.000Z', 4320133120, 'B8:27:EB:61:4F:92', 140),
('v-11', 'ELT9N33Q', '9N33Q8', 'site-elite-club', 'prof-week', 'batch-102', 'unused', '2026-11-19T23:00:00.000Z', NULL, 0, NULL, 140),
('v-12', 'ELT2W65R', '2W65R4', 'site-elite-club', 'prof-week', 'batch-102', 'unused', '2026-11-19T23:00:00.000Z', NULL, 0, NULL, 140),
('v-13', 'ELT5Z18L', '5Z18L9', 'site-elite-club', 'prof-week', 'batch-102', 'revoked', '2026-11-19T23:00:00.000Z', NULL, 0, NULL, 140),
('v-14', 'SRY290411', '290411', 'site-saraya', 'prof-day', 'batch-103', 'active', '2026-11-20T08:00:00.000Z', '2026-11-20T09:05:00.000Z', 2034237440, '90:9C:4A:22:6D:31', 40),
('v-15', 'SRY715902', '715902', 'site-saraya', 'prof-day', 'batch-103', 'active', '2026-11-20T08:00:00.000Z', '2026-11-20T09:30:00.000Z', 1174405120, '28:16:AD:77:09:B5', 40),
('v-16', 'SRY403812', '403812', 'site-saraya', 'prof-day', 'batch-103', 'unused', '2026-11-20T08:00:00.000Z', NULL, 0, NULL, 40),
('v-17', 'SRY668129', '668129', 'site-saraya', 'prof-day', 'batch-103', 'unused', '2026-11-20T08:00:00.000Z', NULL, 0, NULL, 40),
('v-18', 'SRY119504', '119504', 'site-saraya', 'prof-day', 'batch-103', 'unused', '2026-11-20T08:00:00.000Z', NULL, 0, NULL, 40);

INSERT OR IGNORE INTO sessions (
  id, username, voucher_code, site_id, profile_name, ip_address, mac_address, device_name,
  uptime_sec, remaining_sec, rx_bytes, tx_bytes, rx_rate_kbps, tx_rate_kbps, blocked
) VALUES
('sess-1', 'VER482910', 'VER482910', 'site-verona', 'Cobra-3H-10M', '10.5.50.14', 'A4:83:E7:21:9B:04', 'iPhone 15 Pro', 4512, 6288, 882900992, 123731968, 6420, 1120, 0),
('sess-2', 'ELT8K29M', 'ELT8K29M', 'site-elite-club', 'Cobra-7D-15M', '10.6.10.88', '3C:22:FB:89:0A:51', 'MacBook Air M3', 18420, 586380, 2537553920, 429916160, 11850, 2450, 0),
('sess-3', 'SRY290411', 'SRY290411', 'site-saraya', 'Cobra-24H-18M', '10.7.20.31', '90:9C:4A:22:6D:31', 'Galaxy S24 Ultra', 6910, 79490, 2034237440, 309329920, 14120, 3180, 0),
('sess-4', 'VER910344', 'VER910344', 'site-verona', 'Cobra-3H-10M', '10.5.50.29', '7C:50:49:11:3A:88', 'ThinkPad X1', 2520, 8280, 429916160, 77594624, 4310, 890, 0),
('sess-5', 'ELT4P71X', 'ELT4P71X', 'site-elite-club', 'Cobra-7D-15M', '10.6.10.104', 'B8:27:EB:61:4F:92', 'iPad Pro 12.9', 12900, 591900, 1698693120, 225443840, 8740, 1620, 0),
('sess-6', 'SRY715902', 'SRY715902', 'site-saraya', 'Cobra-24H-18M', '10.7.20.47', '28:16:AD:77:09:B5', 'Xiaomi 14', 5400, 81000, 1174405120, 199229440, 9640, 1920, 0);

INSERT OR IGNORE INTO settlements (id, site_id, period_label, vouchers_sold, gross_sales, cobra_share, venue_share, status, created_at, notes) VALUES
('set-1', 'site-verona', 'أكتوبر 2026 — النصف الثاني', 380, 7600, 3800, 3800, 'settled', '2026-11-10T11:00:00.000Z', 'تم التحصيل نقداً وتسليم كشف مبيعات الكاشير'),
('set-2', 'site-elite-club', 'نوفمبر 2026 — الأسبوع الأول', 245, 14700, 8085, 6615, 'pending', '2026-11-18T11:00:00.000Z', 'بانتظار مراجعة حسابات النادي الأسبوعية'),
('set-3', 'site-saraya', 'نوفمبر 2026 — الأسبوع الأول', 190, 5700, 2565, 3135, 'pending', '2026-11-19T11:00:00.000Z', 'تسوية أسبوعية جارية');

INSERT OR IGNORE INTO portals (site_id, title, subtitle, welcome_message, accent_color, auth_mode, enable_trial, trial_minutes, support_phone, footer_note) VALUES
('site-verona', 'أهلاً بك في كافيه فيرونا لاونج', 'إنترنت فائق السرعة عبر شبكة كوبرا', 'أدخل رمز الكارت المطبوع على الفاتورة للاستمتاع بالاتصال فوراً.', '#10B981', 'voucher_only', 1, 10, '01009402280', 'مدعوم بتقنية كوبرا للشبكات · الدعم الفني متاح 24/7'),
('site-elite-club', 'شبكة أعضاء نادي النخبة الرياضي', 'تغطية Wi-Fi 6 شاملة لجميع الملاعب واللاونج', 'سجّل الدخول برقم عضويتك أو رمز كارت الإنترنت الخاص بك.', '#10B981', 'user_pass', 0, 15, '01009402280', 'بإدارة شركة كوبرا للحلول الذكية'),
('site-saraya', 'لاونج السرايا VIP', 'اتصال مستقر للعمل والألعاب والبث المباشر', 'أدخل كود الدخول من الكاشير للاتصال بالشبكة.', '#10B981', 'voucher_only', 1, 10, '01009402280', 'خدمة الإنترنت بإدارة كوبرا للشبكات'),
('site-peak-club', 'نادي القمة والسبا', 'واي فاي فائق السرعة للأعضاء والزوار', 'يرجى إدخال رمز الكارت لتفعيل الجلسة.', '#10B981', 'voucher_only', 0, 10, '01009402280', 'تطوير وتشغيل شركة كوبرا');

INSERT OR IGNORE INTO traffic_history (id, time, download_mbps, upload_mbps, active_users) VALUES
(1, '09:00', 92, 18, 64),
(2, '11:00', 138, 27, 102),
(3, '13:00', 185, 34, 148),
(4, '15:00', 210, 41, 174),
(5, '17:00', 268, 53, 215),
(6, '19:00', 342, 69, 268),
(7, '21:00', 389, 78, 304),
(8, '23:00', 343, 74, 256);
