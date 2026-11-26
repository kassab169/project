'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ImagePlus,
  Save,
  Trash2,
  Wifi,
} from 'lucide-react';
import { useCobra } from '@/context/CobraContext';
import type { PortalConfig } from '@/types/mikrotik';
import { readAndCompressLogoFile } from '@/utils/imageUpload';
import { generateCaptivePortalHtml } from '@/utils/mikrotikScripts';

export default function PortalPage() {
  const { db, savePortal, notify } = useCobra();
  const [selectedSiteId, setSelectedSiteId] = useState('');
  const [saving, setSaving] = useState(false);
  const [copiedHtml, setCopiedHtml] = useState(false);
  const [bannerImgErr, setBannerImgErr] = useState(false);
  const [logoImgErr, setLogoImgErr] = useState(false);
  const clientLogoInputRef = useRef<HTMLInputElement | null>(null);

  const [form, setForm] = useState<PortalConfig>({
    siteId: 'default',
    title: 'أهلاً بك في شبكة كوبرا',
    subtitle: 'إنترنت فائق السرعة عبر شبكة كوبرا',
    welcomeMessage: 'أدخل رمز الكارت للاستمتاع بالإنترنت فوراً.',
    accentColor: '#10B981',
    authMode: 'voucher_only',
    enableTrial: true,
    trialMinutes: 10,
    supportPhone: '01009402280',
    footerNote: 'مدعوم بتقنية كوبرا للشبكات',
    clientLogoUrl: '',
  });

  useEffect(() => {
    if (!db) return;
    if (!selectedSiteId && db.sites[0]) {
      setSelectedSiteId(db.sites[0].id);
    }
  }, [db, selectedSiteId]);

  useEffect(() => {
    if (!db || !selectedSiteId) return;
    const existing = db.portals[selectedSiteId];
    const site = db.sites.find((s) => s.id === selectedSiteId);
    if (existing) {
      setForm({ ...existing, clientLogoUrl: existing.clientLogoUrl || '' });
    } else if (site) {
      setForm({
        siteId: site.id,
        title: `أهلاً بك في ${site.name}`,
        subtitle: 'إنترنت فائق السرعة عبر شبكة كوبرا',
        welcomeMessage: 'أدخل رمز الكارت للاستمتاع بالإنترنت فوراً.',
        accentColor: '#10B981',
        authMode: 'voucher_only',
        enableTrial: true,
        trialMinutes: 10,
        supportPhone: db.settings.phone,
        footerNote: `مدعوم بتقنية ${db.settings.companyName}`,
        clientLogoUrl: '',
      });
    }
  }, [selectedSiteId, db]);

  useEffect(() => {
    setLogoImgErr(false);
  }, [form.clientLogoUrl, db?.settings.logoUrl]);

  if (!db) return null;

  const { sites, settings: company } = db;
  const selectedSite = sites.find((s) => s.id === selectedSiteId) || sites[0];

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSite) return;
    setSaving(true);
    try {
      await savePortal(selectedSite.id, form);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'فشل حفظ صفحة الدخول', 'err');
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadHtml = () => {
    if (!selectedSite) return;
    const html = generateCaptivePortalHtml(form, selectedSite, company);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `login-${selectedSite.id}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyHtml = async () => {
    if (!selectedSite) return;
    const html = generateCaptivePortalHtml(form, selectedSite, company);
    await navigator.clipboard.writeText(html);
    setCopiedHtml(true);
    setTimeout(() => setCopiedHtml(false), 1800);
  };

  const handleClientLogoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readAndCompressLogoFile(file);
      setForm((prev) => ({ ...prev, clientLogoUrl: dataUrl }));
      notify('تم إضافة شعار العميل — اضغط حفظ التصميم لاعتماده');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'تعذر رفع شعار العميل', 'err');
    } finally {
      e.target.value = '';
    }
  };

  const previewLogoSrc =
    form.clientLogoUrl?.trim() ||
    company.logoUrl?.trim() ||
    '/images/cobra_emblem.jpg';

  if (!selectedSite) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-12 text-center text-sm text-slate-500">
        أضف موقعاً أولاً لتصميم صفحة الدخول الخاصة به
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Configuration Form */}
      <form
        onSubmit={handleSave}
        className="xl:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              مصمم صفحة دخول العملاء (Captive Portal)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              تصدير ملف login.html جاهز للرفع مباشرة داخل مجلد hotspot في راوتر MikroTik
            </p>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
            اختر الكافيه / النادي
          </label>
          <select
            value={selectedSiteId}
            onChange={(e) => setSelectedSiteId(e.target.value)}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
          >
            {sites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.hotspotDomain})
              </option>
            ))}
          </select>
        </div>

        {/* Client / Venue Logo Picker */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-3.5 flex flex-col sm:flex-row sm:items-center gap-3.5">
          {!logoImgErr ? (
            <img
              src={previewLogoSrc}
              alt={selectedSite.name}
              referrerPolicy="no-referrer"
              onError={() => setLogoImgErr(true)}
              className="w-12 h-12 rounded-xl object-contain bg-white dark:bg-slate-950 p-1 border border-slate-200 dark:border-slate-700 shrink-0"
            />
          ) : (
            <div className="w-12 h-12 rounded-xl bg-emerald-600 flex items-center justify-center font-bold text-white shrink-0">
              C
            </div>
          )}

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  شعار العميل / المكان (يظهر للزوار في صفحة الدخول)
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {form.clientLogoUrl
                    ? 'يظهر شعار العميل المخصص في البوابة وملف login.html'
                    : 'في حال عدم الرفع يظهر شعار الشركة تلقائياً'}
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => clientLogoInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  {form.clientLogoUrl ? 'تغيير الشعار' : 'رفع شعار العميل'}
                </button>
                {form.clientLogoUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, clientLogoUrl: '' }))
                    }
                    title="إزالة شعار العميل"
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 px-2.5 py-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    إزالة
                  </button>
                )}
                <input
                  ref={clientLogoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleClientLogoUpload}
                  className="hidden"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              العنوان الرئيسي للصفحة
            </label>
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              العنوان الفرعي
            </label>
            <input
              value={form.subtitle}
              onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
            رسالة الترحيب وإرشاد العميل
          </label>
          <textarea
            rows={2}
            value={form.welcomeMessage}
            onChange={(e) => setForm({ ...form, welcomeMessage: e.target.value })}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              طريقة تسجيل الدخول
            </label>
            <select
              value={form.authMode}
              onChange={(e) =>
                setForm({
                  ...form,
                  authMode: e.target.value as 'voucher_only' | 'user_pass',
                })
              }
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
            >
              <option value="voucher_only">رمز الكارت فقط (Voucher PIN)</option>
              <option value="user_pass">اسم مستخدم + كلمة مرور</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              لون الهوية (Accent Color)
            </label>
            <div className="flex items-center gap-2">
              {['#10B981', '#0EA5E9', '#F59E0B', '#E11D48'].map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setForm({ ...form, accentColor: hex })}
                  className={`w-8 h-8 rounded-lg border-2 cursor-pointer transition-transform ${
                    form.accentColor === hex
                      ? 'border-white scale-105'
                      : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: hex }}
                  aria-label={`اختيار لون ${hex}`}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
          <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={form.enableTrial}
              onChange={(e) => setForm({ ...form, enableTrial: e.target.checked })}
              className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            تفعيل زر التجربة المجانية (Hotspot Trial)
          </label>

          {form.enableTrial && (
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                مدة التجربة (دقائق)
              </label>
              <input
                type="number"
                min={3}
                max={60}
                value={form.trialMinutes}
                onChange={(e) => setForm({ ...form, trialMinutes: Number(e.target.value) })}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-xs font-mono text-slate-900 dark:text-white"
              />
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              رقم الدعم الفني
            </label>
            <input
              value={form.supportPhone}
              onChange={(e) => setForm({ ...form, supportPhone: e.target.value })}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-mono text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              نص التذييل (Footer)
            </label>
            <input
              value={form.footerNote}
              onChange={(e) => setForm({ ...form, footerNote: e.target.value })}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'جاري الحفظ...' : 'حفظ التصميم'}
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyHtml}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              {copiedHtml ? (
                <Check className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              {copiedHtml ? 'تم النسخ' : 'نسخ HTML'}
            </button>
            <button
              type="button"
              onClick={handleDownloadHtml}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 px-4 py-2 text-xs font-medium text-white cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              تحميل login.html
            </button>
          </div>
        </div>
      </form>

      {/* Live Preview */}
      <div className="xl:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#0B0F17] p-6 flex flex-col items-center">
        <div className="w-full flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-4">
          <span>معاينة حية على شاشة هاتف العميل</span>
          <span className="font-mono">{selectedSite.hotspotDomain}/login</span>
        </div>

        <div className="w-full max-w-sm rounded-2xl border border-slate-800 bg-[#111827] text-white overflow-hidden shadow-xl">
          <div className="relative h-40 w-full overflow-hidden bg-slate-900">
            {!bannerImgErr ? (
              <img
                src="/images/cafe_lounge_portal.jpg"
                alt={selectedSite.name}
                referrerPolicy="no-referrer"
                onError={() => setBannerImgErr(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-slate-800 to-slate-950 flex items-center justify-center">
                <Wifi className="w-10 h-10 text-emerald-500/60" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#111827] via-[#111827]/45 to-transparent" />
            <div className="absolute bottom-3 right-4 left-4 flex items-center gap-3">
              {!logoImgErr ? (
                <img
                  src={previewLogoSrc}
                  alt={form.clientLogoUrl ? selectedSite.name : company.englishName}
                  referrerPolicy="no-referrer"
                  onError={() => setLogoImgErr(true)}
                  className="w-11 h-11 rounded-xl object-contain bg-white/95 p-0.5 border border-white/20 shrink-0"
                />
              ) : (
                <div className="w-11 h-11 rounded-xl bg-emerald-600 flex items-center justify-center font-bold text-white shrink-0">
                  C
                </div>
              )}
              <div className="min-w-0">
                <div className="text-[11px] font-medium text-emerald-400 truncate">
                  {selectedSite.ssid}
                </div>
                <div className="text-sm font-bold text-white truncate">{form.title}</div>
              </div>
            </div>
          </div>

          <div className="p-5 space-y-4">
            <div className="text-xs text-slate-300 leading-relaxed">
              <div className="font-semibold text-white mb-1">{form.subtitle}</div>
              {form.welcomeMessage}
            </div>

            <div className="space-y-3">
              <div>
                <div className="text-[11px] text-slate-400 mb-1">
                  {form.authMode === 'voucher_only'
                    ? 'رمز الكارت (PIN)'
                    : 'اسم المستخدم / رمز الكارت'}
                </div>
                <div className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-center font-mono text-sm tracking-widest text-slate-400">
                  VER482910
                </div>
              </div>

              {form.authMode === 'user_pass' && (
                <div>
                  <div className="text-[11px] text-slate-400 mb-1">كلمة المرور</div>
                  <div className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-center font-mono text-sm text-slate-500">
                    ••••••
                  </div>
                </div>
              )}

              <div
                className="w-full rounded-lg py-2.5 text-center text-xs font-bold text-slate-950"
                style={{ backgroundColor: form.accentColor }}
              >
                اتصال بالإنترنت الآن
              </div>

              {form.enableTrial && (
                <div className="w-full rounded-lg border border-slate-700 py-2 text-center text-xs text-slate-300">
                  تجربة مجانية لمدة {form.trialMinutes} دقائق
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-800 text-[11px] text-slate-400 text-center">
              {form.footerNote} · دعم: <span className="font-mono">{form.supportPhone}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
