'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Building2,
  Download,
  Globe,
  ImagePlus,
  Percent,
  Phone,
  RotateCcw,
  Save,
  Server,
  Upload,
} from 'lucide-react';
import { useCobra } from '@/context/CobraContext';
import { API_BASE_URL, cobraApi } from '@/lib/api';
import type { CompanySettings } from '@/types/mikrotik';
import { readAndCompressLogoFile } from '@/utils/imageUpload';

export default function SettingsPage() {
  const { db, saveSettings, refresh, notify } = useCobra();
  const [form, setForm] = useState<CompanySettings>({
    companyName: 'كوبرا للشبكات والحلول الذكية',
    englishName: 'Cobra Networks',
    phone: '01009402280',
    currency: 'ج.م',
    defaultSharePercent: 50,
    dnsPortal: 'cobra.wifi',
    logoUrl: '',
  });
  const [saving, setSaving] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const [restoreMsg, setRestoreMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (db?.settings) {
      setForm({ ...db.settings, logoUrl: db.settings.logoUrl || '' });
    }
  }, [db]);

  useEffect(() => {
    setLogoError(false);
  }, [form.logoUrl]);

  if (!db) return null;

  const { settings, sites, profiles } = db;

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      await cobraApi.restoreBackup(parsed);
      setRestoreMsg('تمت استعادة قاعدة البيانات بنجاح عبر NestJS API');
      await refresh();
    } catch {
      setRestoreMsg('تعذر استعادة ملف النسخة الاحتياطية');
    } finally {
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveSettings(form);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'تعذر حفظ الإعدادات', 'err');
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readAndCompressLogoFile(file);
      setForm((prev) => ({ ...prev, logoUrl: dataUrl }));
      notify('تم تجهيز شعار الشركة — اضغط حفظ الإعدادات لتثبيته');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'تعذر رفع الشعار', 'err');
    } finally {
      e.target.value = '';
    }
  };

  const activeLogoSrc = form.logoUrl?.trim() || '/images/cobra_emblem.jpg';

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Main Settings Form */}
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-6"
        >
          <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              إعدادات شركة كوبرا والشبكة الرئيسية
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              تحكم في بيانات الهوية التجارية والشعار الرسمي، العملة الافتراضية، ونطاق صفحة الدخول الموحد للكروت
            </p>
          </div>

          {/* Company Logo Editor */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="shrink-0 flex items-center gap-3">
              {!logoError ? (
                <img
                  src={activeLogoSrc}
                  alt={form.englishName}
                  referrerPolicy="no-referrer"
                  onError={() => setLogoError(true)}
                  className="w-16 h-16 rounded-xl object-contain bg-white dark:bg-slate-950 p-1 border border-slate-200 dark:border-slate-700 shrink-0"
                />
              ) : (
                <div className="w-16 h-16 rounded-xl bg-emerald-600 text-white flex items-center justify-center text-2xl font-bold shrink-0">
                  C
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    شعار الشركة الرسمي
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {form.logoUrl
                      ? 'تم رفع شعار مخصص للشركة — اضغط حفظ الإعدادات لتثبيته'
                      : 'يظهر في لوحة الإدارة، صفحة تسجيل الدخول، والكروت المطبوعة'}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    رفع الشعار
                  </button>
                  {form.logoUrl && (
                    <button
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, logoUrl: '' }))}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      الافتراضي
                    </button>
                  )}
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="sm:col-span-2">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2">
                <Building2 className="w-3.5 h-3.5 text-emerald-500" />
                اسم الشركة الرسمي (يظهر على الكروت وتصفيات الحساب)
              </label>
              <input
                required
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2">
                الاسم التجاري بالإنجليزية
              </label>
              <input
                required
                value={form.englishName}
                onChange={(e) => setForm({ ...form, englishName: e.target.value })}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2">
                <Phone className="w-3.5 h-3.5 text-emerald-500" />
                رقم الدعم الفني الموحد
              </label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2">
                العملة الافتراضية
              </label>
              <select
                value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value })}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
              >
                <option value="ج.م">جنيه مصري (ج.م)</option>
                <option value="ر.س">ريال سعودي (ر.س)</option>
                <option value="د.إ">درهم إماراتي (د.إ)</option>
                <option value="$">دولار أمريكي ($)</option>
              </select>
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2">
                <Percent className="w-3.5 h-3.5 text-emerald-500" />
                نسبة الشراكة الافتراضية للكافيه / النادي (%)
              </label>
              <input
                type="number"
                min={0}
                max={95}
                value={form.defaultSharePercent}
                onChange={(e) =>
                  setForm({ ...form, defaultSharePercent: Number(e.target.value) })
                }
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2">
                <Globe className="w-3.5 h-3.5 text-emerald-500" />
                نطاق DNS لصفحة الهوتسبوت (Hotspot DNS Name)
              </label>
              <input
                value={form.dnsPortal}
                onChange={(e) => setForm({ ...form, dnsPortal: e.target.value })}
                placeholder="cobra.wifi"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
              />
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                يُستخدم هذا النطاق تلقائياً في توليد سكربتات RouterOS وروابط الـ QR على الكروت المطبوعة.
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => setForm(settings)}
              className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              إعادة التعيين
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-6 py-2.5 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {saving ? 'جاري الحفظ...' : 'حفظ إعدادات كوبرا'}
            </button>
          </div>
        </form>

        {/* Brand & Summary Card */}
        <div className="xl:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-5">
          <div className="flex items-center gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
            {!logoError ? (
              <img
                src={activeLogoSrc}
                alt={form.englishName}
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="w-16 h-16 rounded-xl object-contain bg-white dark:bg-slate-950 p-1 border border-slate-200 dark:border-slate-700 shrink-0"
              />
            ) : (
              <div className="w-16 h-16 rounded-xl bg-emerald-600 text-white flex items-center justify-center text-2xl font-bold shrink-0">
                C
              </div>
            )}
            <div className="min-w-0">
              <div className="text-base font-bold text-slate-900 dark:text-white truncate">
                {form.companyName}
              </div>
              <div className="text-xs font-mono text-emerald-600 dark:text-emerald-400 mt-0.5 truncate">
                {form.englishName}
              </div>
            </div>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800/70">
              <span className="text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
                <Server className="w-3.5 h-3.5 text-emerald-500" />
                رابط الباك إند (NestJS)
              </span>
              <span dir="ltr" className="font-mono text-emerald-600 dark:text-emerald-400 truncate max-w-[180px]">
                {API_BASE_URL}
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800/70">
              <span className="text-slate-500 dark:text-slate-400">المواقع المربوطة</span>
              <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                {sites.length} مواقع
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800/70">
              <span className="text-slate-500 dark:text-slate-400">باقات السرعة المعرّفة</span>
              <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                {profiles.length} باقات
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800/70">
              <span className="text-slate-500 dark:text-slate-400">نطاق الدخول</span>
              <span className="font-mono text-slate-900 dark:text-white">{form.dnsPortal}</span>
            </div>
            <div className="flex items-center justify-between py-2">
              <span className="text-slate-500 dark:text-slate-400">نسبة كوبرا الافتراضية</span>
              <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {100 - (form.defaultSharePercent || 0)}%
              </span>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                قاعدة البيانات المحلية (SQLite · cobra.db)
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                قاعدة بيانات محلية بالكامل داخل NestJS Backend بدون أي اعتماد على السحابة
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  cobraApi
                    .downloadBackup('sqlite')
                    .catch((err) =>
                      notify(
                        err instanceof Error
                          ? err.message
                          : 'تعذر تحميل قاعدة البيانات',
                        'err',
                      ),
                    )
                }
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 px-3 py-2 text-xs font-medium text-white whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-emerald-400" />
                تحميل ملف cobra.db
              </button>

              <button
                type="button"
                onClick={() =>
                  cobraApi
                    .downloadBackup('json')
                    .catch((err) =>
                      notify(
                        err instanceof Error
                          ? err.message
                          : 'تعذر تحميل النسخة الاحتياطية',
                        'err',
                      ),
                    )
                }
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-emerald-500" />
                نسخة JSON
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                استعادة نسخة احتياطية (JSON)
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                onChange={handleRestoreFile}
                className="hidden"
              />
            </div>

            {restoreMsg && (
              <div className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                {restoreMsg}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
