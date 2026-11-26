'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { useCobra } from '@/context/CobraContext';

export const LoginView: React.FC = () => {
  const { authStatus, authLoading, error, checkAuthStatus, login } = useCobra();

  const [isDark, setIsDark] = useState(true);
  const [logoError, setLogoError] = useState(false);
  const [bgError, setBgError] = useState(false);

  const companyLogoSrc = authStatus?.logoUrl?.trim() || '/images/cobra_emblem.jpg';

  useEffect(() => {
    setLogoError(false);
  }, [companyLogoSrc]);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!identifier.trim()) {
      setFormError('يرجى إدخال اسم المستخدم أو البريد الإلكتروني');
      return;
    }

    setSubmitting(true);
    try {
      await login(identifier.trim(), password);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'تعذر إتمام تسجيل الدخول',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 items-stretch bg-slate-50 dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100">
      {/* Right Column (RTL): Login-Only Panel */}
      <div className="lg:col-span-5 flex flex-col justify-between bg-white dark:bg-[#0F1522] border-l border-slate-200 dark:border-slate-800 p-6 sm:p-10 lg:p-12">
        {/* Top Row: Brand & Theme Switch */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            {!logoError ? (
              <img
                src={companyLogoSrc}
                alt={authStatus?.englishName || 'Cobra Networks'}
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="w-10 h-10 rounded-lg object-contain bg-white dark:bg-slate-950 p-0.5 border border-slate-200 dark:border-slate-700 shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold text-lg shrink-0">
                C
              </div>
            )}
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                {authStatus?.englishName || 'Cobra Networks'}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {authStatus?.companyName || 'كوبرا للشبكات والحلول الذكية'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsDark((d) => !d)}
            aria-label="تبديل المظهر"
            className="rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        {/* Center Login Form */}
        <div className="w-full max-w-md mx-auto my-10">
          {authLoading ? (
            <div className="space-y-4">
              <div className="h-7 w-48 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse" />
              <div className="h-4 w-72 rounded bg-slate-100 dark:bg-slate-800/60 animate-pulse" />
              <div className="h-11 rounded-lg bg-slate-100 dark:bg-slate-800/60 animate-pulse mt-6" />
              <div className="h-11 rounded-lg bg-slate-100 dark:bg-slate-800/60 animate-pulse" />
              <div className="h-11 rounded-lg bg-emerald-600/30 animate-pulse" />
            </div>
          ) : error && !authStatus ? (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-6 space-y-4">
              <div className="flex items-center gap-2.5 text-rose-600 dark:text-rose-400 font-bold text-sm">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <span>تعذر الاتصال بخادم الباك إند</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                تأكد من تشغيل سيرفر NestJS ثم أعد المحاولة. ({error})
              </p>
              <button
                type="button"
                onClick={() => checkAuthStatus()}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                إعادة المحاولة
              </button>
            </div>
          ) : (
            <div>
              <div className="mb-7">
                <div className="text-xs font-medium text-emerald-600 dark:text-emerald-400 mb-2">
                  بوابة الإدارة المركزية · MikroTik Hotspot
                </div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white leading-snug">
                  تسجيل الدخول إلى لوحة كوبرا
                </h1>
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  أدخل اسم المستخدم أو البريد الإلكتروني وكلمة المرور المخصصة لك من قبل إدارة النظام.
                </p>
              </div>

              {authStatus && !authStatus.hasUsers && (
                <div className="mb-5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-700 dark:text-amber-300 leading-relaxed">
                  لا توجد حسابات مسجلة في قاعدة البيانات بعد. قم بتهيئة حساب المدير العام من السيرفر عبر{' '}
                  <span dir="ltr" className="font-mono font-semibold">
                    npm run seed:admin
                  </span>{' '}
                  أو تعيين{' '}
                  <span dir="ltr" className="font-mono font-semibold">
                    COBRA_ADMIN_PASSWORD
                  </span>{' '}
                  في ملف{' '}
                  <span dir="ltr" className="font-mono font-semibold">
                    backend/.env
                  </span>
                  .
                </div>
              )}

              {formError && (
                <div className="mb-5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-600 dark:text-rose-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                    اسم المستخدم أو البريد الإلكتروني
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      required
                      dir="ltr"
                      autoComplete="username"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="username or email@domain.com"
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pr-10 pl-3.5 py-2.5 text-sm font-mono text-left text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                    كلمة المرور
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      required
                      dir="ltr"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pr-10 pl-10 py-2.5 text-sm font-mono text-left text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label="إظهار أو إخفاء كلمة المرور"
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full mt-2 inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-5 py-3 text-sm font-semibold text-white transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Lock className="w-4 h-4" />
                  <span>
                    {submitting ? 'جاري التحقق...' : 'تسجيل الدخول'}
                  </span>
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Bottom Policy Note */}
        <div className="pt-5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <span>الدخول مصرح به لحسابات الإدارة والمستخدمين المعتمدين</span>
          </span>
        </div>
      </div>

      {/* Left Column (RTL): Architectural Showcase */}
      <div className="hidden lg:flex lg:col-span-7 relative overflow-hidden bg-[#0B0F17]">
        {!bgError ? (
          <img
            src="/images/cafe_lounge_portal.jpg"
            alt="منصة إدارة راوترات MikroTik"
            referrerPolicy="no-referrer"
            onError={() => setBgError(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-55"
          />
        ) : null}

        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0F17] via-[#0B0F17]/80 to-[#0B0F17]/40" />

        <div className="relative z-10 flex flex-col justify-between p-12 w-full">
          <div className="flex items-center justify-between text-xs text-slate-300">
            <span>منصة إدارة راوترات MikroTik</span>
            <span className="font-mono text-emerald-400">
              {authStatus?.englishName || 'Cobra Networks'}
            </span>
          </div>

          <div className="max-w-xl space-y-8">
            <div className="space-y-3">
              <h2 className="text-3xl font-bold text-white leading-snug">
                إدارة مركزية كاملة لشبكات MikroTik من لوحة واحدة
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                السيطرة الكاملة للشركة على جميع الراوترات والخطوط والباقات وإصدار الكروت ومراجعة التقارير والحسابات المالية لكل موقع، مع متابعة مخصصة لفريق العمل.
              </p>
            </div>

            <div className="border-t border-white/15 divide-y divide-white/10">
              <div className="py-4 flex items-baseline justify-between gap-6">
                <div className="text-sm font-semibold text-white">
                  إدارة مركزية شاملة
                </div>
                <div className="text-xs text-slate-300 text-left">
                  تحكم كامل للشركة في إعدادات الشبكة والراوترات والباقات
                </div>
              </div>
              <div className="py-4 flex items-baseline justify-between gap-6">
                <div className="text-sm font-semibold text-white">
                  متابعة الكروت والاستهلاك
                </div>
                <div className="text-xs text-slate-300 text-left">
                  إصدار ومتابعة الكروت والجلسات النشطة واستهلاك الخطوط المحلية
                </div>
              </div>
              <div className="py-4 flex items-baseline justify-between gap-6">
                <div className="text-sm font-semibold text-white">
                  تقارير وتصفية الحسابات
                </div>
                <div className="text-xs text-slate-300 text-left">
                  مراجعة مبيعات الفروع والحصص المالية بدقة ووضوح
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
