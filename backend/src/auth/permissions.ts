export type BuiltinUserRole =
  | 'super_admin'
  | 'network_engineer'
  | 'cashier'
  | 'venue_partner'
  | 'viewer';

export type UserRole = BuiltinUserRole | (string & {});

export const ALL_PERMISSIONS = [
  'dashboard.view',
  'sites.view',
  'sites.manage',
  'vouchers.view',
  'vouchers.generate',
  'vouchers.manage',
  'profiles.view',
  'profiles.manage',
  'sessions.view',
  'sessions.manage',
  'finance.view',
  'finance.manage',
  'portal.view',
  'portal.manage',
  'settings.manage',
  'users.view',
  'users.manage',
] as const;

export type PermissionKey = (typeof ALL_PERMISSIONS)[number];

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

export interface SafeUser {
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

export const ROLE_LABELS: Record<BuiltinUserRole, string> = {
  super_admin: 'المدير العام (صلاحيات كاملة)',
  network_engineer: 'مهندس شبكات MikroTik',
  cashier: 'كاشير ومبيعات الكروت',
  venue_partner: 'شريك / مدير كافيه',
  viewer: 'مراقب تقارير فقط',
};

export const ROLE_PRESETS: Record<BuiltinUserRole, PermissionKey[]> = {
  super_admin: [...ALL_PERMISSIONS],
  network_engineer: [
    'dashboard.view',
    'sites.view',
    'sites.manage',
    'profiles.view',
    'profiles.manage',
    'sessions.view',
    'sessions.manage',
    'portal.view',
    'portal.manage',
    'vouchers.view',
  ],
  cashier: [
    'dashboard.view',
    'vouchers.view',
    'vouchers.generate',
    'vouchers.manage',
    'profiles.view',
    'sessions.view',
    'finance.view',
  ],
  venue_partner: [
    'dashboard.view',
    'sites.view',
    'vouchers.view',
    'sessions.view',
    'finance.view',
  ],
  viewer: [
    'dashboard.view',
    'sites.view',
    'vouchers.view',
    'profiles.view',
    'sessions.view',
    'finance.view',
  ],
};

export const PERMISSION_GROUPS: {
  group: string;
  items: { key: PermissionKey; label: string }[];
}[] = [
  {
    group: 'لوحة التحكم',
    items: [{ key: 'dashboard.view', label: 'عرض الإحصائيات والرسوم البيانية' }],
  },
  {
    group: 'المواقع والراوترات',
    items: [
      { key: 'sites.view', label: 'عرض الكافيهات وحالة الراوترات' },
      { key: 'sites.manage', label: 'إضافة وتعديل وحذف المواقع وفحص MikroTik API' },
    ],
  },
  {
    group: 'الكروت والدفعات',
    items: [
      { key: 'vouchers.view', label: 'عرض الكروت والطباعة' },
      { key: 'vouchers.generate', label: 'توليد دفعات كروت جديدة' },
      { key: 'vouchers.manage', label: 'فك ارتباط MAC وتعديل وحذف الدفعات' },
    ],
  },
  {
    group: 'الباقات والسرعات',
    items: [
      { key: 'profiles.view', label: 'عرض باقات الهوت سبوت' },
      { key: 'profiles.manage', label: 'إنشاء وتعديل وحذف الباقات' },
    ],
  },
  {
    group: 'الجلسات النشطة',
    items: [
      { key: 'sessions.view', label: 'مراقبة الأجهزة المتصلة' },
      { key: 'sessions.manage', label: 'فصل وحظر الأجهزة المتصلة' },
    ],
  },
  {
    group: 'المحاسبة والتصفية',
    items: [
      { key: 'finance.view', label: 'عرض التسويات المالية والحصص' },
      { key: 'finance.manage', label: 'إنشاء تسوية وتأكيد التحصيل' },
    ],
  },
  {
    group: 'صفحات الدخول والإعدادات',
    items: [
      { key: 'portal.view', label: 'معاينة صفحات Captive Portal' },
      { key: 'portal.manage', label: 'تعديل وتخصيص صفحات الدخول' },
      { key: 'settings.manage', label: 'إعدادات شركة كوبرا والنسخ الاحتياطي' },
    ],
  },
  {
    group: 'إدارة المستخدمين والصلاحيات',
    items: [
      { key: 'users.view', label: 'عرض قائمة المستخدمين والصلاحيات' },
      { key: 'users.manage', label: 'إنشاء وتعديل وتعطيل الحسابات' },
    ],
  },
];

export function sanitizePermissions(
  role: UserRole,
  requested?: string[],
): PermissionKey[] {
  if (role === 'super_admin') {
    return [...ALL_PERMISSIONS];
  }
  const validSet = new Set<string>(ALL_PERMISSIONS);
  const preset =
    role in ROLE_PRESETS
      ? ROLE_PRESETS[role as BuiltinUserRole]
      : [];
  const source = Array.isArray(requested) ? requested : preset;
  const filtered = source.filter((p): p is PermissionKey => validSet.has(p));
  return Array.from(new Set(filtered));
}

export function hasSiteAccess(user: SafeUser, siteId: string): boolean {
  if (user.role === 'super_admin' || user.allowedSiteIds.length === 0) {
    return true;
  }
  return user.allowedSiteIds.includes(siteId);
}
