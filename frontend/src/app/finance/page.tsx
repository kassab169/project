'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Plus, X } from 'lucide-react';
import { useCobra } from '@/context/CobraContext';
import { formatCurrency } from '@/utils/mikrotikScripts';
import { PaginationBar } from '@/components/PaginationBar';

export default function FinancePage() {
  const { db, createSettlement, markSettled, notify } = useCobra();
  const [showModal, setShowModal] = useState(false);
  const [siteId, setSiteId] = useState('');
  const [periodLabel, setPeriodLabel] = useState('نوفمبر 2026 — الأسبوع الثاني');
  const [vouchersSold, setVouchersSold] = useState(150);
  const [grossSales, setGrossSales] = useState(3000);
  const [status, setStatus] = useState<'settled' | 'pending'>('settled');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    if (db && !siteId && db.sites[0]) {
      setSiteId(db.sites[0].id);
    }
  }, [db, siteId]);

  if (!db) return null;

  const { sites, settlements, settings: company } = db;
  const safePage = Math.min(page, Math.max(1, Math.ceil(settlements.length / pageSize)));
  const paginatedSettlements = settlements.slice((safePage - 1) * pageSize, safePage * pageSize);

  const siteMap = new Map(sites.map((s) => [s.id, s]));
  const selectedSite = siteMap.get(siteId);
  const previewVenueShare = selectedSite
    ? Math.round((grossSales * selectedSite.venueSharePercent) / 100)
    : 0;
  const previewCobraShare = grossSales - previewVenueShare;

  const totalGross = settlements.reduce((a, b) => a + b.grossSales, 0);
  const totalCobra = settlements.reduce((a, b) => a + b.cobraShare, 0);
  const totalVenue = settlements.reduce((a, b) => a + b.venueShare, 0);
  const totalPending = settlements
    .filter((s) => s.status === 'pending')
    .reduce((a, b) => a + b.cobraShare, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!siteId || grossSales <= 0) return;
    setSubmitting(true);
    try {
      await createSettlement({
        siteId,
        periodLabel,
        vouchersSold,
        grossSales,
        status,
        notes,
      });
      setShowModal(false);
      setNotes('');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'تعذر تسجيل التسوية', 'err');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Financial Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#111827] divide-y sm:divide-y-0 sm:divide-x sm:divide-x-reverse divide-slate-200 dark:divide-slate-800 overflow-hidden">
        <div className="p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">إجمالي مبيعات الكروت</div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {formatCurrency(totalGross, company.currency)}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">صافي حصة شركة كوبرا</div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
            {formatCurrency(totalCobra, company.currency)}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">حصة الكافيهات والنوادي</div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {formatCurrency(totalVenue, company.currency)}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">مستحقات كوبرا قيد التحصيل</div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400">
            {formatCurrency(totalPending, company.currency)}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            سجل التصفيات المالية وتوزيع الأرباح
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            حساب تلقائي لنسبة شركة كوبرا مقابل نسبة كل كافيه أو نادي
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          تسجيل تصفية حساب جديدة
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <th className="py-3.5 px-6 font-medium">الموقع / الكافيه</th>
                <th className="py-3.5 px-4 font-medium">الفترة</th>
                <th className="py-3.5 px-4 font-medium">الكروت المباعة</th>
                <th className="py-3.5 px-4 font-medium">إجمالي المبيعات</th>
                <th className="py-3.5 px-4 font-medium">حصة كوبرا</th>
                <th className="py-3.5 px-4 font-medium">حصة المكان</th>
                <th className="py-3.5 px-4 font-medium">الحالة</th>
                <th className="py-3.5 px-6 font-medium text-left">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80">
              {paginatedSettlements.map((rec) => {
                const site = siteMap.get(rec.siteId);
                return (
                  <tr
                    key={rec.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <td className="py-3.5 px-6">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {site?.name || rec.siteId}
                      </div>
                      {rec.notes && (
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {rec.notes}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-700 dark:text-slate-300">
                      {rec.periodLabel}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">
                      {rec.vouchersSold}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs tabular-nums font-medium text-slate-900 dark:text-white">
                      {formatCurrency(rec.grossSales, company.currency)}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
                      {formatCurrency(rec.cobraShare, company.currency)}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">
                      {formatCurrency(rec.venueShare, company.currency)}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium">
                      {rec.status === 'settled' ? (
                        <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          تم التحصيل
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                          <Clock className="w-3.5 h-3.5" />
                          قيد الانتظار
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-6 text-left">
                      {rec.status === 'pending' ? (
                        <button
                          type="button"
                          onClick={() => markSettled(rec.id)}
                          className="rounded-md border border-emerald-500/40 px-3 py-1 text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 whitespace-nowrap cursor-pointer"
                        >
                          تأكيد التحصيل
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <PaginationBar
          totalItems={settlements.length}
          currentPage={safePage}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                تسجيل تصفية حساب مع كافيه / نادي
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  الموقع
                </label>
                <select
                  value={siteId}
                  onChange={(e) => setSiteId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                >
                  {sites.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} (نسبة المكان {s.venueSharePercent}%)
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    الفترة المحاسبية
                  </label>
                  <input
                    required
                    value={periodLabel}
                    onChange={(e) => setPeriodLabel(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    عدد الكروت المباعة
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={vouchersSold}
                    onChange={(e) => setVouchersSold(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    إجمالي المبيعات ({company.currency})
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={grossSales}
                    onChange={(e) => setGrossSales(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    حالة التسوية
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as 'settled' | 'pending')}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="settled">تم التحصيل نقداً</option>
                    <option value="pending">قيد الانتظار</option>
                  </select>
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3.5 flex items-center justify-between text-xs">
                <div>
                  <span className="text-slate-500 dark:text-slate-400">حصة كوبرا: </span>
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(previewCobraShare, company.currency)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">حصة المكان: </span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {formatCurrency(previewVenueShare, company.currency)}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  ملاحظات (اختياري)
                </label>
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="تفاصيل التحصيل أو رقم الإيصال"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-emerald-600 hover:bg-emerald-500 px-5 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'جاري الحفظ...' : 'اعتماد التسوية'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
