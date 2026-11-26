'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  cobraApi,
  setApiAuthToken,
  setOnUnauthorized,
} from '@/lib/api';
import type {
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
  VoucherStatus,
} from '@/types/mikrotik';

interface ToastState {
  text: string;
  tone: 'ok' | 'info' | 'err';
}

interface CobraContextValue {
  db: CobraDatabase | null;
  loading: boolean;
  error: string | null;
  pingingId: string | null;
  toast: ToastState | null;
  user: AuthUser | null;
  authStatus: AuthStatus | null;
  authLoading: boolean;
  users: AuthUser[];
  roles: RoleRecord[];
  permissionsMeta: PermissionsMeta | null;
  hasPermission: (perm: PermissionKey) => boolean;
  hasAnyPermission: (perms: PermissionKey[]) => boolean;
  checkAuthStatus: () => Promise<void>;
  login: (identifier: string, password: string) => Promise<void>;
  logout: () => void;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  loadRoles: () => Promise<void>;
  createRole: (payload: {
    name: string;
    slug?: string;
    description?: string;
    permissions: PermissionKey[];
  }) => Promise<RoleRecord>;
  updateRole: (
    id: string,
    payload: {
      name?: string;
      description?: string;
      permissions?: PermissionKey[];
    },
  ) => Promise<RoleRecord>;
  deleteRole: (id: string) => Promise<void>;
  loadUsers: () => Promise<void>;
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
  }) => Promise<AuthUser>;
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
  ) => Promise<AuthUser>;
  resetUserPassword: (id: string, newPassword: string) => Promise<void>;
  deleteUser: (id: string) => Promise<void>;
  clearToast: () => void;
  notify: (text: string, tone?: ToastState['tone']) => void;
  refresh: () => Promise<void>;
  pingSite: (siteId: string) => Promise<void>;
  addSite: (payload: Partial<SiteRouter>) => Promise<void>;
  deleteSite: (siteId: string) => Promise<void>;
  addProfile: (payload: Partial<HotspotProfile>) => Promise<void>;
  deleteProfile: (id: string) => Promise<void>;
  generateBatch: (payload: {
    batchName: string;
    siteId: string;
    profileId: string;
    quantity: number;
    prefix: string;
    codeLength: number;
    charMode: 'numeric' | 'alphanumeric';
  }) => Promise<Voucher[]>;
  updateVoucher: (
    id: string,
    payload: { status?: VoucherStatus; resetMac?: boolean },
  ) => Promise<void>;
  deleteBatch: (batchId: string) => Promise<void>;
  kickSession: (id: string) => Promise<void>;
  toggleBlockSession: (id: string) => Promise<void>;
  createSettlement: (payload: Partial<SettlementRecord>) => Promise<void>;
  markSettled: (id: string) => Promise<void>;
  savePortal: (siteId: string, config: PortalConfig) => Promise<void>;
  saveSettings: (settings: CompanySettings) => Promise<void>;
}

const CobraContext = createContext<CobraContextValue | null>(null);

export const CobraProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatus | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [db, setDb] = useState<CobraDatabase | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pingingId, setPingingId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [roles, setRoles] = useState<RoleRecord[]>([]);
  const [permissionsMeta, setPermissionsMeta] =
    useState<PermissionsMeta | null>(null);

  const notify = useCallback(
    (text: string, tone: ToastState['tone'] = 'ok') => {
      setToast({ text, tone });
      setTimeout(() => {
        setToast((prev) => (prev?.text === text ? null : prev));
      }, 3800);
    },
    [],
  );

  const checkAuthStatus = useCallback(async () => {
    setAuthLoading(true);
    try {
      const status = await cobraApi.getAuthStatus();
      setAuthStatus(status);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'تعذر الاتصال بخادم NestJS API',
      );
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await cobraApi.getBootstrap();
      setDb(data);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'تعذر الاتصال بخادم NestJS API';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    setApiAuthToken(null);
    setUser(null);
    setDb(null);
    setUsers([]);
    setRoles([]);
    setPermissionsMeta(null);
    setError(null);
  }, []);

  useEffect(() => {
    setOnUnauthorized(() => {
      setApiAuthToken(null);
      setUser(null);
      setDb(null);
      setUsers([]);
      setRoles([]);
      setPermissionsMeta(null);
    });
    return () => setOnUnauthorized(null);
  }, []);

  useEffect(() => {
    checkAuthStatus();
  }, [checkAuthStatus]);

  const hasPermission = useCallback(
    (perm: PermissionKey) => {
      if (!user) return false;
      if (user.role === 'super_admin') return true;
      return user.permissions.includes(perm);
    },
    [user],
  );

  const hasAnyPermission = useCallback(
    (perms: PermissionKey[]) => {
      if (!user) return false;
      if (user.role === 'super_admin') return true;
      return perms.some((p) => user.permissions.includes(p));
    },
    [user],
  );

  const login = async (identifier: string, password: string) => {
    const res = await cobraApi.login({ identifier, password });
    setApiAuthToken(res.accessToken);
    setUser(res.user);
    setAuthStatus((prev) => (prev ? { ...prev, hasUsers: true } : prev));
    await refresh();
    notify(`مرحباً ${res.user.fullName}`);
  };

  const changePassword = async (
    currentPassword: string,
    newPassword: string,
  ) => {
    await cobraApi.changePassword({ currentPassword, newPassword });
    notify('تم تحديث كلمة المرور بنجاح');
  };

  const loadRoles = useCallback(async () => {
    if (!hasPermission('users.view')) return;
    const [roleList, meta] = await Promise.all([
      cobraApi.getRoles(),
      cobraApi.getRolePermissionsMeta(),
    ]);
    setRoles(roleList);
    setPermissionsMeta(meta);
  }, [hasPermission]);

  const loadUsers = useCallback(async () => {
    if (!hasPermission('users.view')) return;
    const [list, roleList, meta] = await Promise.all([
      cobraApi.getUsers(),
      cobraApi.getRoles(),
      cobraApi.getRolePermissionsMeta(),
    ]);
    setUsers(list);
    setRoles(roleList);
    setPermissionsMeta(meta);
  }, [hasPermission]);

  const createRole = async (payload: {
    name: string;
    slug?: string;
    description?: string;
    permissions: PermissionKey[];
  }) => {
    const created = await cobraApi.createRole(payload);
    notify(`تم إنشاء الدور الوظيفي "${created.name}" بنجاح`);
    await loadRoles();
    return created;
  };

  const updateRole = async (
    id: string,
    payload: {
      name?: string;
      description?: string;
      permissions?: PermissionKey[];
    },
  ) => {
    const updated = await cobraApi.updateRole(id, payload);
    notify(`تم تحديث مصفوفة صلاحيات "${updated.name}" ومزامنة الحسابات المرتبطة`);
    await Promise.all([loadRoles(), loadUsers()]);
    if (user && user.role === updated.slug) {
      const me = await cobraApi.getMe();
      setUser(me.user);
    }
    return updated;
  };

  const deleteRole = async (id: string) => {
    await cobraApi.deleteRole(id);
    notify('تم حذف الدور الوظيفي من المصفوفة', 'info');
    await loadRoles();
  };

  const createUser = async (payload: {
    fullName: string;
    username: string;
    password: string;
    email?: string;
    phone?: string;
    role: UserRole;
    permissions?: PermissionKey[];
    allowedSiteIds?: string[];
    isActive?: boolean;
  }) => {
    const created = await cobraApi.createUser(payload);
    notify(`تم إنشاء حساب ${created.fullName} بنجاح`);
    await loadUsers();
    return created;
  };

  const updateUser = async (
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
  ) => {
    const updated = await cobraApi.updateUser(id, payload);
    if (user?.id === updated.id) {
      setUser(updated);
    }
    notify('تم تحديث بيانات والدور الوظيفي للمستخدم');
    await loadUsers();
    return updated;
  };

  const resetUserPassword = async (id: string, newPassword: string) => {
    await cobraApi.resetUserPassword(id, newPassword);
    notify('تمت إعادة تعيين كلمة المرور للمستخدم');
  };

  const deleteUser = async (id: string) => {
    await cobraApi.deleteUser(id);
    notify('تم حذف الحساب من النظام', 'info');
    await loadUsers();
  };

  const pingSite = async (siteId: string) => {
    setPingingId(siteId);
    try {
      const data = await cobraApi.pingSite(siteId);
      notify(
        `${data.hostIp}:${data.apiPort} (${data.latencyMs}ms) — ${data.detail}`,
        'info',
      );
      await refresh();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'فشل فحص الاتصال', 'err');
    } finally {
      setPingingId(null);
    }
  };

  const addSite = async (payload: Partial<SiteRouter>) => {
    await cobraApi.createSite(payload);
    notify('تمت إضافة الموقع والراوتر وحفظهما في SQLite بنجاح');
    await refresh();
  };

  const deleteSite = async (siteId: string) => {
    await cobraApi.deleteSite(siteId);
    notify('تم حذف الموقع من قاعدة البيانات', 'info');
    await refresh();
  };

  const addProfile = async (payload: Partial<HotspotProfile>) => {
    await cobraApi.createProfile(payload);
    notify('تم إنشاء الباقة وبروفايل MikroTik بنجاح');
    await refresh();
  };

  const deleteProfile = async (id: string) => {
    await cobraApi.deleteProfile(id);
    notify('تم حذف الباقة', 'info');
    await refresh();
  };

  const generateBatch = async (payload: {
    batchName: string;
    siteId: string;
    profileId: string;
    quantity: number;
    prefix: string;
    codeLength: number;
    charMode: 'numeric' | 'alphanumeric';
  }): Promise<Voucher[]> => {
    const data = await cobraApi.generateVouchers(payload);
    notify(
      `تم توليد ${data.vouchers.length} كارت وحفظهم عبر NestJS API بنجاح`,
    );
    await refresh();
    return data.vouchers;
  };

  const updateVoucher = async (
    id: string,
    payload: { status?: VoucherStatus; resetMac?: boolean },
  ) => {
    await cobraApi.updateVoucher(id, payload);
    notify(
      payload.resetMac ? 'تم فك ارتباط MAC بنجاح' : 'تم تحديث حالة الكارت',
    );
    await refresh();
  };

  const deleteBatch = async (batchId: string) => {
    await cobraApi.deleteBatch(batchId);
    notify('تم حذف دفعة الكروت بالكامل', 'info');
    await refresh();
  };

  const kickSession = async (id: string) => {
    await cobraApi.kickSession(id);
    notify('تم فصل الجلسة وإخراج الجهاز من الشبكة', 'info');
    await refresh();
  };

  const toggleBlockSession = async (id: string) => {
    await cobraApi.toggleSessionBlock(id);
    notify('تم تحديث حالة الحظر للجهاز', 'info');
    await refresh();
  };

  const createSettlement = async (payload: Partial<SettlementRecord>) => {
    await cobraApi.createSettlement(payload);
    notify('تم تسجيل التصفية المالية بنجاح');
    await refresh();
  };

  const markSettled = async (id: string) => {
    await cobraApi.updateSettlementStatus(id, 'settled');
    notify('تم تأكيد تحصيل المبلغ');
    await refresh();
  };

  const savePortal = async (siteId: string, config: PortalConfig) => {
    await cobraApi.savePortal(siteId, config);
    notify('تم حفظ إعدادات صفحة الدخول');
    await refresh();
  };

  const saveSettings = async (settings: CompanySettings) => {
    await cobraApi.saveSettings(settings);
    notify('تم تحديث إعدادات شركة كوبرا');
    await refresh();
  };

  return (
    <CobraContext.Provider
      value={{
        db,
        loading,
        error,
        pingingId,
        toast,
        user,
        authStatus,
        authLoading,
        users,
        roles,
        permissionsMeta,
        hasPermission,
        hasAnyPermission,
        checkAuthStatus,
        login,
        logout,
        changePassword,
        loadRoles,
        createRole,
        updateRole,
        deleteRole,
        loadUsers,
        createUser,
        updateUser,
        resetUserPassword,
        deleteUser,
        clearToast: () => setToast(null),
        notify,
        refresh,
        pingSite,
        addSite,
        deleteSite,
        addProfile,
        deleteProfile,
        generateBatch,
        updateVoucher,
        deleteBatch,
        kickSession,
        toggleBlockSession,
        createSettlement,
        markSettled,
        savePortal,
        saveSettings,
      }}
    >
      {children}
    </CobraContext.Provider>
  );
};

export function useCobra() {
  const ctx = useContext(CobraContext);
  if (!ctx) throw new Error('useCobra must be used inside CobraProvider');
  return ctx;
}
