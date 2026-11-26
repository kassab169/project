'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Plus,
  Router,
  Terminal,
  Trash2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { useCobra } from '@/context/CobraContext';
import type { SiteRouter, SiteType } from '@/types/mikrotik';
import { generateSiteSetupScript } from '@/utils/mikrotikScripts';
import { PaginationBar } from '@/components/PaginationBar';

const SITE_TYPE_LABELS: Record<SiteType, string> = {
  cafe: 'كافيه',
  club: 'نادي رياضي',
  lounge: 'لاونج',
};

export default function SitesPage() {
  const { db, addSite, deleteSite, pingSite, pingingId, notify } = useCobra();
  const [filterType, setFilterType] = useState<'all' | SiteType>('all');
  const [search, setSearch] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [scriptSite, setScriptSite] = useState<SiteRouter | null>(null);
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(4);

  const [form, setForm] = useState({
    name: '',
    type: 'cafe' as SiteType,
    city: '',
    routerModel: 'RB4011iGS+RM',
    hostIp: '10.88.50.2',
    apiPort: 8728,
    username: 'cobra_admin',
    hotspotDomain: db?.settings.dnsPortal || 'cobra.wifi',
    ssid: '',
    wanLimitMbps: 100,
    ispProvider: 'WE VDSL 100M (خط المكان المحلي)',
    wanInterface: 'ether1-WAN',
    tunnelType: 'WireGuard (إدارة فقط)',
    maxUsers: 180,
    venueSharePercent: db?.settings.defaultSharePercent || 50,
    contactName: '',
    contactPhone: '',
  });

  if (!db) return null;

  const { sites, profiles, settings: company } = db;

  const filtered = sites.filter((s) => {
    const matchType = filterType === 'all' || s.type === filterType;
    const matchText =
      !search.trim() ||
      s.name.includes(search) ||
      s.city.includes(search) ||
      s.hostIp.includes(search) ||
      s.routerModel.toLowerCase().includes(search.toLowerCase());
    return matchType && matchText;
  });

  const safePage = Math.min(page, Math.max(1, Math.ceil(filtered.length / pageSize)));
  const paginatedSites = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.hostIp.trim()) return;
    setSubmitting(true);
    try {
      await addSite(form);
      setShowAddModal(false);
      setForm({
        ...form,
        name: '',
        city: '',
        ssid: '',
        contactName: '',
        contactPhone: '',
      });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'تعذر إضافة الموقع', 'err');
    } finally {
      setSubmitting(false);
    }
  };

  const activeScript = scriptSite
    ? generateSiteSetupScript(scriptSite, profiles, company)
    : '';

  const handleCopyScript = async () => {
    if (!activeScript) return;
    await navigator.clipboard.writeText(activeScript);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadRsc = () => {
    if (!scriptSite || !activeScript) return;
    const blob = new Blob([activeScript], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${scriptSite.id}-mikrotik-setup.rsc`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-900 p-1 border border-slate-200 dark:border-slate-800">
            {(['all', 'cafe', 'club', 'lounge'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setFilterType(t);
                  setPage(1);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  filterType === t
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {t === 'all' ? 'جميع المواقع' : SITE_TYPE_LABELS[t]}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="بحث باسم الكافيه، IP، أو الموديل..."
            className="w-64 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-3.5 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          إضافة كافيه / نادي جديد
        </button>
      </div>

      {/* Sites Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-12 text-center">
          <Router className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <div className="text-sm font-semibold text-slate-900 dark:text-white">
            لا توجد مواقع مطابقة للبحث
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            أضف أول راوتر MikroTik لربط فرع جديد بشبكة كوبرا
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {paginatedSites.map((site) => (
              <div
                key={site.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 flex flex-col justify-between gap-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                        {SITE_TYPE_LABELS[site.type]} · {site.city}
                      </div>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                        {site.name}
                      </h3>
                    </div>
                    <div className="shrink-0">
                      {site.status === 'online' ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="w-4 h-4" />
                          متصل
                        </span>
                      ) : site.status === 'warning' ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-600 dark:text-amber-400">
                          <AlertTriangle className="w-4 h-4" />
                          ضغط مرتفع
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                          <WifiOff className="w-4 h-4" />
                          منقطع
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-100 dark:border-slate-800/80 text-xs">
                    <div>
                      <div className="text-slate-500 dark:text-slate-400">الراوتر</div>
                      <div className="mt-1 font-mono font-medium text-slate-900 dark:text-slate-100 truncate">
                        {site.routerModel}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500 dark:text-slate-400">عنوان API</div>
                      <div className="mt-1 font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                        {site.hostIp}:{site.apiPort}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500 dark:text-slate-400">المتصلين</div>
                      <div className="mt-1 font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                        {site.activeUsers} / {site.maxUsers}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500 dark:text-slate-400">نسبة المكان</div>
                      <div className="mt-1 font-mono font-medium text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {site.venueSharePercent}%
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <Wifi className="w-3.5 h-3.5 text-emerald-500" />
                      <span className="font-mono">{site.ssid}</span>
                    </span>
                    <span>
                      خط المكان:{' '}
                      <strong className="text-slate-700 dark:text-slate-200 font-medium">
                        {site.ispProvider || `خط محلي ${site.wanLimitMbps}M`}
                      </strong>
                    </span>
                    <span>
                      الربط: <span className="font-mono">{site.tunnelType || 'WireGuard'}</span>
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                    <span>المسؤول: {site.contactName}</span>
                    {site.contactPhone && <span className="font-mono">{site.contactPhone}</span>}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800/80">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setScriptSite(site)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 px-3 py-1.5 text-xs font-medium text-white whitespace-nowrap transition-colors cursor-pointer"
                    >
                      <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                      سكربت التجهيز (.rsc)
                    </button>
                    <button
                      type="button"
                      disabled={pingingId === site.id}
                      onClick={() => pingSite(site.id)}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-emerald-500/60 whitespace-nowrap transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {pingingId === site.id ? 'جاري الفحص...' : 'اختبار الاتصال'}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => deleteSite(site.id)}
                    aria-label="حذف الموقع"
                    className="rounded-lg p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
            <PaginationBar
              totalItems={filtered.length}
              currentPage={safePage}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
              pageSizeOptions={[4, 6, 10, 20]}
            />
          </div>
        </div>
      )}

      {/* Add Site Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                ربط موقع وراوتر MikroTik جديد
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    اسم الكافيه أو النادي
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="مثال: كافيه أوبرا — الزمالك"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    نوع المكان
                  </label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value as SiteType })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="cafe">كافيه</option>
                    <option value="club">نادي رياضي</option>
                    <option value="lounge">لاونج</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    المنطقة / المدينة
                  </label>
                  <input
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="المعادي — القاهرة"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    موديل RouterBoard
                  </label>
                  <select
                    value={form.routerModel}
                    onChange={(e) => setForm({ ...form, routerModel: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="RB4011iGS+RM">RB4011iGS+RM</option>
                    <option value="CCR2004-16G-2S+">CCR2004-16G-2S+</option>
                    <option value="RB3011UiAS-RM">RB3011UiAS-RM</option>
                    <option value="hAP ax³">hAP ax³</option>
                    <option value="RB5009UG+S+IN">RB5009UG+S+IN</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    عنوان IP (VPN / Public)
                  </label>
                  <input
                    required
                    value={form.hostIp}
                    onChange={(e) => setForm({ ...form, hostIp: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    منفذ RouterOS API
                  </label>
                  <input
                    type="number"
                    value={form.apiPort}
                    onChange={(e) => setForm({ ...form, apiPort: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    خط الإنترنت المحلي الخاص بالمكان
                  </label>
                  <input
                    value={form.ispProvider}
                    onChange={(e) => setForm({ ...form, ispProvider: e.target.value })}
                    placeholder="مثال: WE VDSL 100M أو Vodafone Fiber"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    منفذ الإنترنت المحلي بالراوتر (WAN Interface)
                  </label>
                  <input
                    value={form.wanInterface}
                    onChange={(e) => setForm({ ...form, wanInterface: e.target.value })}
                    placeholder="ether1-WAN"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    طريقة الإدارة عن بُعد (Tunnel)
                  </label>
                  <select
                    value={form.tunnelType}
                    onChange={(e) => setForm({ ...form, tunnelType: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="WireGuard (إدارة فقط)">WireGuard (إدارة فقط)</option>
                    <option value="MikroTik Cloud DDNS">MikroTik Cloud DDNS</option>
                    <option value="L2TP / SSTP (إدارة فقط)">L2TP / SSTP (إدارة فقط)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    سرعة خط المكان (Mbps)
                  </label>
                  <input
                    type="number"
                    min={10}
                    value={form.wanLimitMbps}
                    onChange={(e) => setForm({ ...form, wanLimitMbps: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    اسم شبكة الواي فاي (SSID)
                  </label>
                  <input
                    value={form.ssid}
                    onChange={(e) => setForm({ ...form, ssid: e.target.value })}
                    placeholder="Cobra_Guest_WiFi"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    نسبة ربح المكان (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={95}
                    value={form.venueSharePercent}
                    onChange={(e) =>
                      setForm({ ...form, venueSharePercent: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    اسم مسؤول المكان
                  </label>
                  <input
                    value={form.contactName}
                    onChange={(e) => setForm({ ...form, contactName: e.target.value })}
                    placeholder="الاسم الثلاثي"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    رقم هاتف المسؤول
                  </label>
                  <input
                    value={form.contactPhone}
                    onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                    placeholder="0100xxxxxxx"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-emerald-600 hover:bg-emerald-500 px-5 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'جاري الحفظ...' : 'حفظ وربط الموقع'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RouterOS Setup Script Modal */}
      {scriptSite && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-3xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  سكربت تهيئة MikroTik RouterOS — {scriptSite.name}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  انسخ الكود وألصقه في Winbox New Terminal لإنشاء الباقات والحماية و PCQ تلقائياً
                </p>
              </div>
              <button
                type="button"
                onClick={() => setScriptSite(null)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1">
              <pre
                dir="ltr"
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 text-emerald-400 p-4 text-xs font-mono leading-relaxed overflow-x-auto"
              >
                {activeScript}
              </pre>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800 px-6 py-4">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                متوافق مع RouterOS v6 و v7
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleCopyScript}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copied ? 'تم النسخ' : 'نسخ السكربت'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadRsc}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  تحميل ملف .rsc
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
