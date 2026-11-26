export type SiteType = 'cafe' | 'club' | 'lounge';
export type RouterStatus = 'online' | 'warning' | 'offline';
export type VoucherStatus = 'unused' | 'active' | 'expired' | 'revoked';

export interface SiteRouter {
  id: string;
  name: string;
  type: SiteType;
  city: string;
  routerModel: string;
  hostIp: string;
  apiPort: number;
  username: string;
  hotspotDomain: string;
  ssid: string;
  status: RouterStatus;
  cpuLoad: number;
  memoryUsage: number;
  uptime: string;
  activeUsers: number;
  maxUsers: number;
  rxMbps: number;
  txMbps: number;
  wanLimitMbps: number;
  ispProvider?: string;
  wanInterface?: string;
  tunnelType?: string;
  venueSharePercent: number;
  contactName: string;
  contactPhone: string;
  lastSyncAt: string;
}

export interface HotspotProfile {
  id: string;
  name: string;
  routerProfileCode: string;
  price: number;
  validityLabel: string;
  uptimeLimit: string;
  dataLimitMb: number;
  rateLimit: string;
  burstLimit: string;
  sharedUsers: number;
  macCookieTimeout: string;
  description: string;
}

export interface VoucherBatch {
  id: string;
  name: string;
  siteId: string;
  profileId: string;
  quantity: number;
  prefix: string;
  codeLength: number;
  charMode: 'numeric' | 'alphanumeric';
  createdAt: string;
  totalValue: number;
}

export interface Voucher {
  id: string;
  code: string;
  pin: string;
  siteId: string;
  profileId: string;
  batchId: string;
  status: VoucherStatus;
  createdAt: string;
  activatedAt?: string;
  usedBytes: number;
  macAddress?: string;
  price: number;
}

export interface ActiveSession {
  id: string;
  username: string;
  voucherCode: string;
  siteId: string;
  profileName: string;
  ipAddress: string;
  macAddress: string;
  deviceName: string;
  uptimeSec: number;
  remainingSec: number;
  rxBytes: number;
  txBytes: number;
  rxRateKbps: number;
  txRateKbps: number;
  blocked: boolean;
}

export interface SettlementRecord {
  id: string;
  siteId: string;
  periodLabel: string;
  vouchersSold: number;
  grossSales: number;
  cobraShare: number;
  venueShare: number;
  status: 'settled' | 'pending';
  createdAt: string;
  notes: string;
}

export interface PortalConfig {
  siteId: string;
  title: string;
  subtitle: string;
  welcomeMessage: string;
  accentColor: string;
  authMode: 'voucher_only' | 'user_pass' | 'both';
  enableTrial: boolean;
  trialMinutes: number;
  supportPhone: string;
  footerNote: string;
  clientLogoUrl?: string;
}

export interface CompanySettings {
  companyName: string;
  englishName: string;
  phone: string;
  currency: string;
  defaultSharePercent: number;
  dnsPortal: string;
  logoUrl?: string;
}

export interface TrafficPoint {
  time: string;
  downloadMbps: number;
  uploadMbps: number;
  activeUsers: number;
}

export interface CobraDatabase {
  sites: SiteRouter[];
  profiles: HotspotProfile[];
  batches: VoucherBatch[];
  vouchers: Voucher[];
  sessions: ActiveSession[];
  settlements: SettlementRecord[];
  portals: Record<string, PortalConfig>;
  settings: CompanySettings;
  trafficHistory: TrafficPoint[];
}

export type BuiltinUserRole =
  | 'super_admin'
  | 'network_engineer'
  | 'cashier'
  | 'venue_partner'
  | 'viewer';

export type UserRole = BuiltinUserRole | (string & {});

export type PermissionKey =
  | 'dashboard.view'
  | 'sites.view'
  | 'sites.manage'
  | 'vouchers.view'
  | 'vouchers.generate'
  | 'vouchers.manage'
  | 'profiles.view'
  | 'profiles.manage'
  | 'sessions.view'
  | 'sessions.manage'
  | 'finance.view'
  | 'finance.manage'
  | 'portal.view'
  | 'portal.manage'
  | 'settings.manage'
  | 'users.view'
  | 'users.manage';

export interface RoleRecord {
  id: string;
  slug: string;
  name: string;
  description: string;
  permissions: PermissionKey[];
  isSystem: boolean;
  usersCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AuthUser {
  id: string;
  fullName: string;
  username: string;
  email: string;
  phone: string;
  role: UserRole;
  roleName?: string;
  permissions: PermissionKey[];
  allowedSiteIds: string[];
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  createdBy: string | null;
}

export interface AuthStatus {
  hasUsers: boolean;
  companyName: string;
  englishName: string;
  logoUrl?: string;
}

export interface PermissionsMeta {
  roles: {
    role: UserRole;
    label: string;
    defaultPermissions: PermissionKey[];
  }[];
  permissionGroups: {
    group: string;
    items: { key: PermissionKey; label: string }[];
  }[];
}
