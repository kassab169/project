import type {
  ActiveSession,
  AuthStatus,
  AuthUser,
  CobraDatabase,
  CompanySettings,
  HotspotProfile,
  PermissionKey,
  PermissionsMeta,
  PortalConfig,
  RoleRecord,
  SettlementRecord,
  SiteRouter,
  UserRole,
  Voucher,
  VoucherBatch,
  VoucherStatus,
} from '@/types/mikrotik';

const CONFIGURED_API_URL = (
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api'
).replace(/\/+$/, '');

export function getApiBaseUrl(): string {
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host !== 'localhost' && host !== '127.0.0.1') {
      return '/api';
    }
  }
  return CONFIGURED_API_URL;
}

export const API_BASE_URL = CONFIGURED_API_URL;

// Keep session token strictly in memory (never localStorage / sessionStorage)
let memoryAuthToken: string | null = null;
let onUnauthorizedHandler: (() => void) | null = null;

export function setApiAuthToken(token: string | null) {
  memoryAuthToken = token;
}

export function getApiAuthToken(): string | null {
  return memoryAuthToken;
}

export function setOnUnauthorized(handler: (() => void) | null) {
  onUnauthorizedHandler = handler;
}

async function request<T>(
  path: string,
  init?: RequestInit,
  options?: { skipUnauthorizedHook?: boolean },
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((init?.headers as Record<string, string>) || {}),
  };

  if (memoryAuthToken) {
    headers.Authorization = `Bearer ${memoryAuthToken}`;
  }

  const res = await fetch(`${getApiBaseUrl()}${path}`, {
    ...init,
    headers,
    cache: 'no-store',
  });

  if (res.status === 401 && !options?.skipUnauthorizedHook) {
    memoryAuthToken = null;
    onUnauthorizedHandler?.();
  }

  if (!res.ok) {
    let message = `خطأ في الخادم (${res.status})`;
    try {
      const errBody = (await res.json()) as { message?: string | string[] };
      if (Array.isArray(errBody.message)) {
        message = errBody.message.join(' · ');
      } else if (errBody.message) {
        message = errBody.message;
      }
    } catch {
      // ignore non-json error bodies
    }
    throw new Error(message);
  }

  return (await res.json()) as T;
}

export const cobraApi = {
  getBaseUrl: () => getApiBaseUrl(),

  getHealth: () =>
    request<{
      ok: boolean;
      service: string;
      engine: string;
      dbSizeBytes: number;
      sitesCount: number;
      timestamp: string;
    }>('/health', undefined, { skipUnauthorizedHook: true }),

  // Authentication (Login Only - Users created inside dashboard)
  getAuthStatus: () =>
    request<AuthStatus>('/auth/status', undefined, { skipUnauthorizedHook: true }),

  login: (payload: { identifier: string; password: string }) =>
    request<{ accessToken: string; user: AuthUser }>(
      '/auth/login',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      { skipUnauthorizedHook: true },
    ),

  getMe: () => request<{ user: AuthUser }>('/auth/me'),

  changePassword: (payload: { currentPassword: string; newPassword: string }) =>
    request<{ ok: boolean; message: string }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Roles & Permissions Matrix CRUD
  getRoles: () => request<RoleRecord[]>('/roles'),
  getRolePermissionsMeta: () =>
    request<PermissionsMeta>('/roles/permissions-meta'),
  createRole: (payload: {
    name: string;
    slug?: string;
    description?: string;
    permissions: PermissionKey[];
  }) =>
    request<RoleRecord>('/roles', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateRole: (
    id: string,
    payload: {
      name?: string;
      description?: string;
      permissions?: PermissionKey[];
    },
  ) =>
    request<RoleRecord>(`/roles/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteRole: (id: string) =>
    request<{ ok: boolean; deletedId: string }>(`/roles/${id}`, {
      method: 'DELETE',
    }),

  // Users & Permissions (Internal Only)
  getPermissionsMeta: () => request<PermissionsMeta>('/roles/permissions-meta'),
  getUsers: () => request<AuthUser[]>('/users'),
  createUser: (payload: {
    fullName: string;
    username: string;
    password: string;
    email?: string;
    phone?: string;
    role: UserRole;
    permissions?: PermissionKey[];
    allowedSiteIds?: string[];
    isActive?: boolean;
  }) =>
    request<AuthUser>('/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateUser: (
    id: string,
    payload: {
      fullName?: string;
      email?: string;
      phone?: string;
      role?: UserRole;
      permissions?: PermissionKey[];
      allowedSiteIds?: string[];
      isActive?: boolean;
    },
  ) =>
    request<AuthUser>(`/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  resetUserPassword: (id: string, newPassword: string) =>
    request<{ ok: boolean; message: string }>(`/users/${id}/reset-password`, {
      method: 'POST',
      body: JSON.stringify({ newPassword }),
    }),
  deleteUser: (id: string) =>
    request<{ ok: boolean; deletedId: string }>(`/users/${id}`, {
      method: 'DELETE',
    }),

  getBootstrap: () => request<CobraDatabase>('/bootstrap'),

  // Sites & Routers
  getSites: () => request<SiteRouter[]>('/sites'),
  createSite: (payload: Partial<SiteRouter>) =>
    request<SiteRouter>('/sites', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateSite: (id: string, payload: Partial<SiteRouter>) =>
    request<SiteRouter>(`/sites/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteSite: (id: string) =>
    request<{ ok: boolean; deletedId: string }>(`/sites/${id}`, {
      method: 'DELETE',
    }),
  pingSite: (id: string) =>
    request<{
      siteId: string;
      hostIp: string;
      apiPort: number;
      reachable: boolean;
      latencyMs: number;
      mode: string;
      detail: string;
    }>(`/sites/${id}/ping`, { method: 'POST' }),

  // Profiles
  getProfiles: () => request<HotspotProfile[]>('/profiles'),
  createProfile: (payload: Partial<HotspotProfile>) =>
    request<HotspotProfile>('/profiles', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteProfile: (id: string) =>
    request<{ ok: boolean; deletedId: string }>(`/profiles/${id}`, {
      method: 'DELETE',
    }),

  // Vouchers & Batches
  generateVouchers: (payload: {
    batchName: string;
    siteId: string;
    profileId: string;
    quantity: number;
    prefix: string;
    codeLength: number;
    charMode: 'numeric' | 'alphanumeric';
  }) =>
    request<{ batch: VoucherBatch; vouchers: Voucher[] }>('/vouchers/generate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateVoucher: (
    id: string,
    payload: { status?: VoucherStatus; resetMac?: boolean },
  ) =>
    request<Voucher>(`/vouchers/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteBatch: (batchId: string) =>
    request<{ ok: boolean; deletedBatchId: string }>(`/vouchers/batch/${batchId}`, {
      method: 'DELETE',
    }),

  // Active Sessions
  kickSession: (id: string) =>
    request<{ ok: boolean; kickedId: string }>(`/sessions/${id}/kick`, {
      method: 'POST',
    }),
  toggleSessionBlock: (id: string) =>
    request<ActiveSession>(`/sessions/${id}/toggle-block`, {
      method: 'POST',
    }),

  // Financial Settlements
  createSettlement: async (payload: Partial<SettlementRecord>) => {
    const created = await request<SettlementRecord>('/settlements', {
      method: 'POST',
      body: JSON.stringify({
        siteId: payload.siteId,
        periodLabel: payload.periodLabel,
        vouchersSold: payload.vouchersSold,
        grossSales: payload.grossSales,
        notes: payload.notes,
      }),
    });
    if (payload.status === 'settled') {
      return request<SettlementRecord>(`/settlements/${created.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'settled' }),
      });
    }
    return created;
  },
  updateSettlementStatus: (id: string, status: 'settled' | 'pending') =>
    request<SettlementRecord>(`/settlements/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  // Captive Portals
  savePortal: (siteId: string, config: PortalConfig) =>
    request<PortalConfig>(`/portals/${siteId}`, {
      method: 'PUT',
      body: JSON.stringify({
        title: config.title,
        subtitle: config.subtitle,
        welcomeMessage: config.welcomeMessage,
        accentColor: config.accentColor,
        authMode: config.authMode,
        enableTrial: config.enableTrial,
        trialMinutes: config.trialMinutes,
        supportPhone: config.supportPhone,
        footerNote: config.footerNote,
        clientLogoUrl: config.clientLogoUrl || '',
      }),
    }),

  // Company Settings
  saveSettings: (settings: CompanySettings) =>
    request<CompanySettings>('/settings', {
      method: 'PUT',
      body: JSON.stringify({
        companyName: settings.companyName,
        englishName: settings.englishName,
        phone: settings.phone,
        currency: settings.currency,
        defaultSharePercent: settings.defaultSharePercent,
        dnsPortal: settings.dnsPortal,
        logoUrl: settings.logoUrl || '',
      }),
    }),

  // Authenticated Backups
  downloadBackup: async (type: 'json' | 'sqlite') => {
    const endpoint = type === 'sqlite' ? '/backup/sqlite' : '/backup';
    const res = await fetch(`${getApiBaseUrl()}${endpoint}`, {
      headers: memoryAuthToken
        ? { Authorization: `Bearer ${memoryAuthToken}` }
        : undefined,
      cache: 'no-store',
    });
    if (!res.ok) {
      throw new Error('تعذر تحميل النسخة الاحتياطية');
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const today = new Date().toISOString().slice(0, 10);
    a.download =
      type === 'sqlite' ? `cobra-${today}.db` : `cobra-backup-${today}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },

  restoreBackup: (payload: unknown) =>
    request<CobraDatabase>('/backup/restore', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
