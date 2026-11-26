PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS sites (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'cafe',
  city TEXT NOT NULL DEFAULT '',
  router_model TEXT NOT NULL,
  host_ip TEXT NOT NULL,
  api_port INTEGER NOT NULL DEFAULT 8728,
  username TEXT NOT NULL DEFAULT 'cobra_admin',
  hotspot_domain TEXT NOT NULL DEFAULT 'cobra.wifi',
  ssid TEXT NOT NULL DEFAULT 'Cobra_WiFi',
  status TEXT NOT NULL DEFAULT 'online',
  cpu_load INTEGER NOT NULL DEFAULT 15,
  memory_usage INTEGER NOT NULL DEFAULT 30,
  uptime TEXT NOT NULL DEFAULT '0 يوم · 00:00:00',
  active_users INTEGER NOT NULL DEFAULT 0,
  max_users INTEGER NOT NULL DEFAULT 150,
  rx_mbps REAL NOT NULL DEFAULT 0,
  tx_mbps REAL NOT NULL DEFAULT 0,
  wan_limit_mbps INTEGER NOT NULL DEFAULT 100,
  isp_provider TEXT NOT NULL DEFAULT '',
  wan_interface TEXT NOT NULL DEFAULT 'ether1-WAN',
  tunnel_type TEXT NOT NULL DEFAULT 'WireGuard (إدارة فقط)',
  venue_share_percent INTEGER NOT NULL DEFAULT 50,
  contact_name TEXT NOT NULL DEFAULT '',
  contact_phone TEXT NOT NULL DEFAULT '',
  last_sync_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS profiles (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  router_profile_code TEXT NOT NULL,
  price REAL NOT NULL DEFAULT 0,
  validity_label TEXT NOT NULL,
  uptime_limit TEXT NOT NULL,
  data_limit_mb INTEGER NOT NULL DEFAULT 0,
  rate_limit TEXT NOT NULL,
  burst_limit TEXT NOT NULL DEFAULT '',
  shared_users INTEGER NOT NULL DEFAULT 1,
  mac_cookie_timeout TEXT NOT NULL DEFAULT '6h',
  description TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS batches (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  site_id TEXT NOT NULL,
  profile_id TEXT NOT NULL,
  quantity INTEGER NOT NULL,
  prefix TEXT NOT NULL,
  code_length INTEGER NOT NULL,
  char_mode TEXT NOT NULL DEFAULT 'numeric',
  created_at TEXT NOT NULL,
  total_value REAL NOT NULL DEFAULT 0,
  FOREIGN KEY (site_id) REFERENCES sites(id) ON DELETE CASCADE,
  FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS vouchers (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  pin TEXT NOT NULL,
  site_id TEXT NOT NULL,
  profile_id TEXT NOT NULL,
  batch_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'unused',
  created_at TEXT NOT NULL,
  activated_at TEXT,
  used_bytes INTEGER NOT NULL DEFAULT 0,
  mac_address TEXT,
  price REAL NOT NULL DEFAULT 0,
  FOREIGN KEY (site_id) REFERENCES sites(id) ON DELETE CASCADE,
  FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE,
  FOREIGN KEY (batch_id) REFERENCES batches(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL,
  voucher_code TEXT NOT NULL,
  site_id TEXT NOT NULL,
  profile_name TEXT NOT NULL,
  ip_address TEXT NOT NULL,
  mac_address TEXT NOT NULL,
  device_name TEXT NOT NULL,
  uptime_sec INTEGER NOT NULL DEFAULT 0,
  remaining_sec INTEGER NOT NULL DEFAULT 0,
  rx_bytes INTEGER NOT NULL DEFAULT 0,
  tx_bytes INTEGER NOT NULL DEFAULT 0,
  rx_rate_kbps INTEGER NOT NULL DEFAULT 0,
  tx_rate_kbps INTEGER NOT NULL DEFAULT 0,
  blocked INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (site_id) REFERENCES sites(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS settlements (
  id TEXT PRIMARY KEY,
  site_id TEXT NOT NULL,
  period_label TEXT NOT NULL,
  vouchers_sold INTEGER NOT NULL DEFAULT 0,
  gross_sales REAL NOT NULL DEFAULT 0,
  cobra_share REAL NOT NULL DEFAULT 0,
  venue_share REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  FOREIGN KEY (site_id) REFERENCES sites(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS portals (
  site_id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL,
  welcome_message TEXT NOT NULL,
  accent_color TEXT NOT NULL DEFAULT '#10B981',
  auth_mode TEXT NOT NULL DEFAULT 'voucher_only',
  enable_trial INTEGER NOT NULL DEFAULT 1,
  trial_minutes INTEGER NOT NULL DEFAULT 10,
  support_phone TEXT NOT NULL DEFAULT '',
  footer_note TEXT NOT NULL DEFAULT '',
  client_logo_url TEXT NOT NULL DEFAULT '',
  FOREIGN KEY (site_id) REFERENCES sites(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  company_name TEXT NOT NULL,
  english_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  currency TEXT NOT NULL,
  default_share_percent INTEGER NOT NULL,
  dns_portal TEXT NOT NULL,
  logo_url TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS traffic_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  time TEXT NOT NULL,
  download_mbps REAL NOT NULL,
  upload_mbps REAL NOT NULL,
  active_users INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS roles (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  permissions TEXT NOT NULL DEFAULT '[]',
  is_system INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  username TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'viewer',
  permissions TEXT NOT NULL DEFAULT '[]',
  allowed_site_ids TEXT NOT NULL DEFAULT '[]',
  is_active INTEGER NOT NULL DEFAULT 1,
  last_login_at TEXT,
  created_at TEXT NOT NULL,
  created_by TEXT
);

CREATE INDEX IF NOT EXISTS idx_vouchers_site ON vouchers(site_id);
CREATE INDEX IF NOT EXISTS idx_vouchers_batch ON vouchers(batch_id);
CREATE INDEX IF NOT EXISTS idx_vouchers_status ON vouchers(status);
CREATE INDEX IF NOT EXISTS idx_sessions_site ON sessions(site_id);
CREATE INDEX IF NOT EXISTS idx_settlements_site ON settlements(site_id);
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_roles_slug ON roles(slug);
