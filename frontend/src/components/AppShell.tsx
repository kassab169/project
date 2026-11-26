'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  AlertCircle,
  Gauge,
  KeyRound,
  LayoutDashboard,
  Lock,
  LogOut,
  Moon,
  Paintbrush,
  RefreshCw,
  Router,
  Settings,
  Shield,
  ShieldCheck,
  Sun,
  Ticket,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useCobra } from '@/context/CobraContext';
import { getApiBaseUrl } from '@/lib/api';
import type { PermissionKey } from '@/types/mikrotik';
import { LoginView } from './LoginView';

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  requiredAny: PermissionKey[];
}

const NAV_ITEMS: NavItem[] = [
  {
    href: '/',
    label: 'لوحة التحكم',
    icon: LayoutDashboard,
    requiredAny: ['dashboard.view'],
  },
  {
    href: '/sites',
    label: 'المواقع والراوترات',
    icon: Router,
    requiredAny: ['sites.view', 'sites.manage'],
  },
  {
    href: '/vouchers',
    label: 'توليد وإدارة الكروت',
    icon: Ticket,
    requiredAny: ['vouchers.view', 'vouchers.generate', 'vouchers.manage'],
  },
  {
    href: '/profiles',
    label: 'الباقات والسرعات',
    icon: Gauge,
    requiredAny: ['profiles.view', 'profiles.manage'],
  },
  {
    href: '/sessions',
    label: 'الجلسات النشطة',
    icon: Activity,
    requiredAny: ['sessions.view', 'sessions.manage'],
  },
  {
    href: '/finance',
    label: 'المحاسبة والتصفية',
    icon: Wallet,
    requiredAny: ['finance.view', 'finance.manage'],
  },
  {
    href: '/portal',
    label: 'صفحة دخول العملاء',
    icon: Paintbrush,
    requiredAny: ['portal.view', 'portal.manage'],
  },
  {
    href: '/roles',
    label: 'الأدوار والصلاحيات',
    icon: Shield,
    requiredAny: ['users.view', 'users.manage'],
  },
  {
    href: '/users',
    label: 'المستخدمين',
    icon: Users,
    requiredAny: ['users.view', 'users.manage'],
  },
  {
    href: '/settings',
    label: 'إعدادات شركة كوبرا',
    icon: Settings,
    requiredAny: ['settings.manage'],
  },
];

const ROLE_LABELS: Record<string, string> = {
  super_admin: 'المدير العام',
  network_engineer: 'مهندس شبكات',
  cashier: 'كاشير الكروت',
  venue_partner: 'شريك / مدير كافيه',
  viewer: 'مراقب تقارير',
};

export const AppShell: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const pathname = usePathname();
  const router = useRouter();
  const {
    db,
    user,
    loading,
    error,
    toast,
    clearToast,
    refresh,
    logout,
    changePassword,
    hasPermission,
    hasAnyPermission,
  } = useCobra();

  const [isDark, setIsDark] = useState(true);
  const [logoError, setLogoError] = useState(false);

  const companyLogoSrc = db?.settings.logoUrl?.trim() || '/images/cobra_emblem.jpg';

  useEffect(() => {
    setLogoError(false);
  }, [companyLogoSrc]);

  const [pwdModalOpen, setPwdModalOpen] = useState(false);
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [pwdError, setPwdError] = useState<string | null>(null);
  const [pwdSaving, setPwdSaving] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  const visibleNavItems = useMemo(
    () => NAV_ITEMS.filter((item) => hasAnyPermission(item.requiredAny)),
    [hasAnyPermission],
  );

  // If unauthenticated, render dedicated Login / First-Run Setup UI
  if (!user) {
    return <LoginView />;
  }

  const matchedNav = NAV_ITEMS.find((item) =>
    item.href === '/' ? pathname === '/' : pathname.startsWith(item.href),
  );
  const currentNavLabel = matchedNav?.label || 'لوحة التحكم';
  const isRouteAllowed =
    pathname === '/login' ||
    !matchedNav ||
    hasAnyPermission(matchedNav.requiredAny);

  const firstAllowedHref = visibleNavItems[0]?.href || '/';

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdError(null);
    if (newPwd.length < 6) {
      setPwdError('كلمة المرور الجديدة يجب أن لا تقل عن 6 أحرف');
      return;
    }
    setPwdSaving(true);
    try {
      await changePassword(currentPwd, newPwd);
      setPwdModalOpen(false);
      setCurrentPwd('');
      setNewPwd('');
    } catch (err) {
      setPwdError(
        err instanceof Error ? err.message : 'تعذر تغيير كلمة المرور',
      );
    } finally {
      setPwdSaving(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex w-64 shrink-0 flex-col border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1522]">
        <div className="h-16 px-5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-3">
          {!logoError ? (
            <img
              src={companyLogoSrc}
              alt={db?.settings.englishName || 'Cobra Networks'}
              referrerPolicy="no-referrer"
              onError={() => setLogoError(true)}
              className="w-9 h-9 rounded-lg object-contain bg-white dark:bg-slate-950 p-0.5 border border-slate-200 dark:border-slate-700 shrink-0"
            />
          ) : (
            <div className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold shrink-0">
              C
            </div>
          )}
          <div className="min-w-0">
            <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
              {db?.settings.englishName || 'Cobra Networks'}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              إدارة ميكروتك للكافيهات والنوادي
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === '/'
                ? pathname === '/'
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`w-full flex items-center justify-between gap-3 rounded-lg px-3.5 py-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.href === '/sessions' && db && (
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      active ? 'text-emerald-100' : 'text-slate-400'
                    }`}
                  >
                    {db.sessions.length}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Signed-in User Footer */}
        <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
          <div className="px-2.5 py-1.5">
            <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
              {user.fullName}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5 truncate">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span className="truncate">
                {user.roleName || ROLE_LABELS[user.role] || user.role}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono" dir="ltr">
                @{user.username}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPwdModalOpen(true)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>كلمة المرور</span>
            </button>
            <button
              type="button"
              onClick={() => logout()}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-500/30 px-2.5 py-1.5 text-[11px] font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 whitespace-nowrap cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>خروج</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="no-print h-16 px-6 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1522] flex items-center justify-between gap-6 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-base font-bold text-slate-900 dark:text-white whitespace-nowrap shrink-0">
              {currentNavLabel}
            </span>
            <span className="hidden sm:inline text-xs text-slate-400">/</span>
            <span className="hidden sm:inline text-xs text-slate-500 dark:text-slate-400 truncate">
              {db?.settings.companyName || 'كوبرا للشبكات'}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              aria-label="تبديل المظهر"
              className="rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {isDark ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => refresh()}
              aria-label="تحديث البيانات"
              className="rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <RefreshCw
                className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}
              />
            </button>

            <button
              type="button"
              onClick={() => logout()}
              aria-label="تسجيل الخروج"
              className="lg:hidden rounded-lg border border-rose-500/30 p-2 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>

            {hasPermission('vouchers.generate') && (
              <Link
                href="/vouchers"
                className="rounded-lg bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors"
              >
                إصدار كروت جديدة
              </Link>
            )}
          </div>
        </header>

        {/* Mobile/Tablet Horizontal Navigation */}
        <div className="no-print lg:hidden border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1522] px-4 py-2 flex items-center gap-1.5 overflow-x-auto">
          {visibleNavItems.map((item) => {
            const active =
              item.href === '/'
                ? pathname === '/'
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>

        {/* Toast Notification */}
        {toast && (
          <div
            className={`no-print mx-6 mt-4 rounded-lg border px-4 py-2.5 text-xs font-medium flex items-center justify-between ${
              toast.tone === 'err'
                ? 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-300'
                : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
            }`}
          >
            <span>{toast.text}</span>
            <button
              type="button"
              onClick={clearToast}
              className="hover:underline cursor-pointer"
            >
              إغلاق
            </button>
          </div>
        )}

        {/* Viewport Body */}
        <main className="flex-1 p-6 max-w-[1440px] w-full mx-auto">
          {!isRouteAllowed ? (
            <div className="rounded-xl border border-amber-500/30 bg-white dark:bg-[#111827] p-8 text-center max-w-lg mx-auto mt-8 space-y-4">
              <Lock className="w-10 h-10 text-amber-500 mx-auto" />
              <div className="text-base font-bold text-slate-900 dark:text-white">
                ليس لديك صلاحية للوصول إلى هذه الصفحة
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                حسابك الحالي ({user.roleName || ROLE_LABELS[user.role] || user.role}) لا يملك صلاحية عرض هذا القسم. يمكنك التواصل مع المدير العام لتعديل صلاحياتك.
              </p>
              <button
                type="button"
                onClick={() => router.push(firstAllowedHref)}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-5 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                العودة إلى القسم المتاح
              </button>
            </div>
          ) : error ? (
            <div className="rounded-xl border border-rose-500/30 bg-white dark:bg-[#111827] p-8 text-center max-w-xl mx-auto mt-8 space-y-4">
              <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
              <div className="text-base font-bold text-slate-900 dark:text-white">
                تعذر الاتصال بخادم الباك إند (NestJS API)
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                تأكد من تشغيل مجلد{' '}
                <span className="font-mono font-semibold">backend</span> على
                العنوان{' '}
                <span className="font-mono text-emerald-500">
                  {getApiBaseUrl()}
                </span>{' '}
                ثم اضغط إعادة المحاولة. ({error})
              </p>
              <button
                type="button"
                onClick={() => refresh()}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-5 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                إعادة المحاولة
              </button>
            </div>
          ) : loading && !db ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-28 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] animate-pulse"
                />
              ))}
            </div>
          ) : (
            children
          )}
        </main>
      </div>

      {/* Change Password Modal */}
      {pwdModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                تغيير كلمة المرور
              </h3>
              <button
                type="button"
                onClick={() => setPwdModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {pwdError && (
              <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-600 dark:text-rose-300">
                {pwdError}
              </div>
            )}

            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                  كلمة المرور الحالية
                </label>
                <input
                  required
                  dir="ltr"
                  type="password"
                  value={currentPwd}
                  onChange={(e) => setCurrentPwd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 text-sm font-mono text-left text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                  كلمة المرور الجديدة
                </label>
                <input
                  required
                  dir="ltr"
                  type="password"
                  minLength={6}
                  value={newPwd}
                  onChange={(e) => setNewPwd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 text-sm font-mono text-left text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPwdModalOpen(false)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={pwdSaving}
                  className="rounded-lg bg-emerald-600 hover:bg-emerald-500 px-5 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                >
                  {pwdSaving ? 'جاري التحديث...' : 'حفظ كلمة المرور'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
