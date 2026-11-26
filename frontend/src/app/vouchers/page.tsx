'use client';

import React, { useEffect, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Printer,
  RotateCcw,
  Terminal,
  Ticket,
  Trash2,
  X,
} from 'lucide-react';
import { useCobra } from '@/context/CobraContext';
import type { SiteRouter, Voucher, VoucherBatch, VoucherStatus } from '@/types/mikrotik';
import {
  formatBytes,
  formatCurrency,
  generateVouchersRscScript,
} from '@/utils/mikrotikScripts';
import { VoucherPrintModal } from '@/components/VoucherPrintModal';
import { PaginationBar } from '@/components/PaginationBar';

const STATUS_META: Record<VoucherStatus, { label: string; colorClass: string }> = {
  unused: { label: 'جاهز للبيع', colorClass: 'text-emerald-600 dark:text-emerald-400' },
  active: { label: 'قيد الاستخدام', colorClass: 'text-sky-600 dark:text-sky-400' },
  expired: { label: 'منتهي', colorClass: 'text-slate-500 dark:text-slate-400' },
  revoked: { label: 'ملغي', colorClass: 'text-rose-600 dark:text-rose-400' },
};

export default function VouchersPage() {
  const { db, generateBatch, updateVoucher, deleteBatch, notify } = useCobra();
  const [siteId, setSiteId] = useState('');
  const [profileId, setProfileId] = useState('');
  const [quantity, setQuantity] = useState(20);
  const [prefix, setPrefix] = useState('CBR');
  const [codeLength, setCodeLength] = useState(6);
  const [charMode, setCharMode] = useState<'numeric' | 'alphanumeric'>('numeric');
  const [batchName, setBatchName] = useState('');
  const [generating, setGenerating] = useState(false);

  const [filterSite, setFilterSite] = useState('all');
  const [filterStatus, setFilterStatus] = useState<'all' | VoucherStatus>('all');
  const [searchCode, setSearchCode] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [printVouchers, setPrintVouchers] = useState<Voucher[] | null>(null);
  const [printSite, setPrintSite] = useState<SiteRouter | undefined>(undefined);
  const [rscModalBatch, setRscModalBatch] = useState<{
    title: string;
    script: string;
    filename: string;
  } | null>(null);
  const [copiedRsc, setCopiedRsc] = useState(false);

  useEffect(() => {
    if (!db) return;
    if (!siteId && db.sites[0]) setSiteId(db.sites[0].id);
    if (!profileId && (db.profiles[1] || db.profiles[0])) {
      setProfileId((db.profiles[1] || db.profiles[0]).id);
    }
  }, [db, siteId, profileId]);

  if (!db) return null;

  const { sites, profiles, batches, vouchers, settings: company } = db;
  const siteMap = new Map(sites.map((s) => [s.id, s]));
  const profileMap = new Map(profiles.map((p) => [p.id, p]));

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!siteId || !profileId) return;
    setGenerating(true);
    try {
      const created = await generateBatch({
        batchName,
        siteId,
        profileId,
        quantity,
        prefix,
        codeLength,
        charMode,
      });
      setBatchName('');
      if (created.length > 0) {
        setPrintSite(siteMap.get(siteId));
        setPrintVouchers(created);
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'فشل توليد الكروت', 'err');
    } finally {
      setGenerating(false);
    }
  };

  const filteredVouchers = vouchers.filter((v) => {
    const matchSite = filterSite === 'all' || v.siteId === filterSite;
    const matchStatus = filterStatus === 'all' || v.status === filterStatus;
    const matchCode =
      !searchCode.trim() ||
      v.code.toLowerCase().includes(searchCode.trim().toLowerCase());
    return matchSite && matchStatus && matchCode;
  });

  const safePage = Math.min(page, Math.max(1, Math.ceil(filteredVouchers.length / pageSize)));
  const paginatedVouchers = filteredVouchers.slice((safePage - 1) * pageSize, safePage * pageSize);

  const openBatchPrint = (batch: VoucherBatch) => {
    const batchVouchers = vouchers.filter((v) => v.batchId === batch.id);
    setPrintSite(siteMap.get(batch.siteId));
    setPrintVouchers(batchVouchers);
  };

  const openBatchRsc = (batch: VoucherBatch) => {
    const batchVouchers = vouchers.filter((v) => v.batchId === batch.id);
    const site = siteMap.get(batch.siteId) || sites[0];
    if (!site) return;
    const script = generateVouchersRscScript(batchVouchers, site, profiles);
    setRscModalBatch({
      title: `كود استيراد دفعة: ${batch.name}`,
      script,
      filename: `${batch.id}-vouchers.rsc`,
    });
  };

  const exportCsv = (list: Voucher[], fileName: string) => {
    const header = 'Code,Site,Profile,Price,Status,UsedMB,MAC\n';
    const rows = list
      .map((v) => {
        const sName = siteMap.get(v.siteId)?.name || v.siteId;
        const pName = profileMap.get(v.profileId)?.routerProfileCode || v.profileId;
        return `"${v.code}","${sName}","${pName}",${v.price},"${v.status}",${Math.round(
          v.usedBytes / (1024 * 1024),
        )},"${v.macAddress || ''}"`;
      })
      .join('\n');
    const blob = new Blob(['\uFEFF' + header + rows], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Batch Generator + Recent Batches */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleGenerate}
          className="xl:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-4"
        >
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              توليد دفعة كروت إنترنت جديدة
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              إصدار أكواد مشفرة جاهزة للطباعة الحرارية أو الرفع المباشر لراوتر ميكروتك
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                الكافيه / النادي المستهدف
              </label>
              <select
                value={siteId}
                onChange={(e) => setSiteId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
              >
                {sites.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                الباقة والسرعة
              </label>
              <select
                value={profileId}
                onChange={(e) => setProfileId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
              >
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.price} {company.currency})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                عدد الكروت (1 - 250)
              </label>
              <input
                type="number"
                min={1}
                max={250}
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                بادئة الكود (Prefix)
              </label>
              <input
                maxLength={5}
                value={prefix}
                onChange={(e) => setPrefix(e.target.value.toUpperCase())}
                placeholder="CBR"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                طول الأرقام/الحروف
              </label>
              <select
                value={codeLength}
                onChange={(e) => setCodeLength(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
              >
                <option value={5}>5 خانات</option>
                <option value={6}>6 خانات</option>
                <option value={7}>7 خانات</option>
                <option value={8}>8 خانات</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                نمط الرموز
              </label>
              <select
                value={charMode}
                onChange={(e) =>
                  setCharMode(e.target.value as 'numeric' | 'alphanumeric')
                }
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
              >
                <option value="numeric">أرقام فقط (سهل للعميل)</option>
                <option value="alphanumeric">أرقام وحروف إنجليزية</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              مسمى الدفعة (اختياري)
            </label>
            <input
              value={batchName}
              onChange={(e) => setBatchName(e.target.value)}
              placeholder="مثال: دفعة كاشير الويك إند"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="pt-2 flex items-center justify-between gap-3">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              القيمة الإجمالية:{' '}
              <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                {formatCurrency(
                  quantity * (profileMap.get(profileId)?.price || 0),
                  company.currency,
                )}
              </span>
            </div>
            <button
              type="submit"
              disabled={generating || !sites.length}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-5 py-2.5 text-xs font-semibold text-white whitespace-nowrap transition-colors cursor-pointer disabled:opacity-50"
            >
              <Ticket className="w-4 h-4" />
              {generating ? 'جاري التوليد...' : 'توليد وطباعة الدفعة'}
            </button>
          </div>
        </form>

        {/* Batches History */}
        <div className="xl:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                سجل دفعات الكروت المُصدرة ({batches.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                اطبع أي دفعة على طابعة 80mm أو ورق A4 أو صدّرها كملف .rsc لراوتر ميكروتك
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-[390px] overflow-y-auto">
            {batches.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                لم يتم إصدار أي دفعات بعد
              </div>
            ) : (
              batches.map((b) => {
                const s = siteMap.get(b.siteId);
                const p = profileMap.get(b.profileId);
                return (
                  <div
                    key={b.id}
                    className="px-6 py-4 flex flex-wrap items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {b.name}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span>{s?.name || b.siteId}</span>
                        <span>·</span>
                        <span>{p?.name || b.profileId}</span>
                        <span>·</span>
                        <span className="font-mono tabular-nums">{b.quantity} كارت</span>
                        <span>·</span>
                        <span className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                          {formatCurrency(b.totalValue, company.currency)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => openBatchPrint(b)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-emerald-500/60 whitespace-nowrap cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        طباعة
                      </button>
                      <button
                        type="button"
                        onClick={() => openBatchRsc(b)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 px-3 py-1.5 text-xs font-medium text-white whitespace-nowrap cursor-pointer"
                      >
                        <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                        .rsc
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteBatch(b.id)}
                        aria-label="حذف الدفعة"
                        className="rounded-lg p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Individual Vouchers Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              value={searchCode}
              onChange={(e) => {
                setSearchCode(e.target.value);
                setPage(1);
              }}
              placeholder="بحث برمز الكارت..."
              className="w-52 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-xs font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
            />
            <select
              value={filterSite}
              onChange={(e) => {
                setFilterSite(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
            >
              <option value="all">جميع المواقع</option>
              {sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-900 p-1 border border-slate-200 dark:border-slate-800">
              {(['all', 'unused', 'active', 'expired', 'revoked'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    setFilterStatus(st);
                    setPage(1);
                  }}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap cursor-pointer ${
                    filterStatus === st
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {st === 'all' ? 'الكل' : STATUS_META[st].label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => exportCsv(filteredVouchers, 'cobra-vouchers.csv')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              تصدير CSV
            </button>
            <button
              type="button"
              disabled={filteredVouchers.length === 0}
              onClick={() => {
                setPrintSite(filterSite !== 'all' ? siteMap.get(filterSite) : undefined);
                setPrintVouchers(filteredVouchers);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap cursor-pointer disabled:opacity-50"
            >
              <Printer className="w-3.5 h-3.5" />
              طباعة المحدد ({Math.min(filteredVouchers.length, 48)})
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <th className="py-3 px-6 font-medium">رمز الكارت</th>
                <th className="py-3 px-4 font-medium">الموقع</th>
                <th className="py-3 px-4 font-medium">الباقة</th>
                <th className="py-3 px-4 font-medium">الحالة</th>
                <th className="py-3 px-4 font-medium">الاستهلاك</th>
                <th className="py-3 px-4 font-medium">جهاز العميل (MAC)</th>
                <th className="py-3 px-4 font-medium">السعر</th>
                <th className="py-3 px-6 font-medium text-left">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80">
              {paginatedVouchers.map((v) => {
                const site = siteMap.get(v.siteId);
                const prof = profileMap.get(v.profileId);
                const meta = STATUS_META[v.status];
                return (
                  <tr
                    key={v.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <td className="py-3 px-6 font-mono font-semibold text-slate-900 dark:text-white tracking-wider">
                      {v.code}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300">
                      {site?.name || v.siteId}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400">
                      {prof?.name || v.profileId}
                    </td>
                    <td className="py-3 px-4 text-xs font-medium">
                      <span className={`inline-flex items-center gap-1.5 ${meta.colorClass}`}>
                        {v.status === 'unused' ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : v.status === 'active' ? (
                          <Clock className="w-3.5 h-3.5" />
                        ) : (
                          <Ban className="w-3.5 h-3.5" />
                        )}
                        {meta.label}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                      {formatBytes(v.usedBytes)}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-500 dark:text-slate-400">
                      {v.macAddress || '—'}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-800 dark:text-slate-200">
                      {formatCurrency(v.price, company.currency)}
                    </td>
                    <td className="py-3 px-6 text-left">
                      <div className="inline-flex items-center gap-2">
                        {v.macAddress && (
                          <button
                            type="button"
                            title="فك ربط MAC"
                            onClick={() => updateVoucher(v.id, { resetMac: true })}
                            className="rounded border border-slate-200 dark:border-slate-700 p-1 text-slate-500 hover:text-emerald-500 cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            updateVoucher(v.id, {
                              status: v.status === 'revoked' ? 'unused' : 'revoked',
                            })
                          }
                          className="rounded border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-rose-500 whitespace-nowrap cursor-pointer"
                        >
                          {v.status === 'revoked' ? 'إعادة تفعيل' : 'إلغاء'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <PaginationBar
          totalItems={filteredVouchers.length}
          currentPage={safePage}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </div>

      {printVouchers && (
        <VoucherPrintModal
          vouchers={printVouchers}
          site={printSite}
          profiles={profiles}
          company={company}
          onClose={() => setPrintVouchers(null)}
        />
      )}

      {rscModalBatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-2xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-2xl overflow-hidden flex flex-col max-h-[86vh]">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {rscModalBatch.title}
              </h3>
              <button
                type="button"
                onClick={() => setRscModalBatch(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto flex-1">
              <pre
                dir="ltr"
                className="rounded-lg bg-slate-950 text-emerald-400 p-4 text-xs font-mono leading-relaxed overflow-x-auto"
              >
                {rscModalBatch.script}
              </pre>
            </div>
            <div className="flex items-center justify-end gap-3 border-t border-slate-200 dark:border-slate-800 px-6 py-4">
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(rscModalBatch.script);
                  setCopiedRsc(true);
                  setTimeout(() => setCopiedRsc(false), 1800);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                {copiedRsc ? 'تم النسخ' : 'نسخ الأوامر'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const blob = new Blob([rscModalBatch.script], {
                    type: 'text/plain;charset=utf-8',
                  });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = rscModalBatch.filename;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                تحميل .rsc
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
