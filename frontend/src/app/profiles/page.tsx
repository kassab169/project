'use client';

import React, { useState } from 'react';
import { Gauge, Plus, Trash2, X } from 'lucide-react';
import { useCobra } from '@/context/CobraContext';
import { formatCurrency } from '@/utils/mikrotikScripts';
import { PaginationBar } from '@/components/PaginationBar';

export default function ProfilesPage() {
  const { db, addProfile, deleteProfile, notify } = useCobra();
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [form, setForm] = useState({
    name: '',
    routerProfileCode: '',
    price: 25,
    validityLabel: '4 ساعات',
    uptimeLimit: '04:00:00',
    dataLimitMb: 5120,
    rateLimit: '12M/3M',
    burstLimit: '16M/5M',
    sharedUsers: 1,
    macCookieTimeout: '6h',
    description: '',
  });

  if (!db) return null;

  const { profiles, settings: company } = db;
  const safePage = Math.min(page, Math.max(1, Math.ceil(profiles.length / pageSize)));
  const paginatedProfiles = profiles.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.routerProfileCode.trim()) return;
    setSubmitting(true);
    try {
      await addProfile(form);
      setShowModal(false);
      setForm({ ...form, name: '', routerProfileCode: '', description: '' });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'تعذر إضافة الباقة', 'err');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            باقات الإنترنت وبروفايلات السرعة (Hotspot User Profiles)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            تُترجم هذه الباقات مباشرة إلى أوامر Queue و Burst داخل راوترات MikroTik
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          إضافة باقة جديدة
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <th className="py-3.5 px-6 font-medium">اسم الباقة</th>
                <th className="py-3.5 px-4 font-medium">كود البروفايل (RouterOS)</th>
                <th className="py-3.5 px-4 font-medium">السرعة (Rx/Tx)</th>
                <th className="py-3.5 px-4 font-medium">Burst</th>
                <th className="py-3.5 px-4 font-medium">المدة / الكوتا</th>
                <th className="py-3.5 px-4 font-medium">الأجهزة</th>
                <th className="py-3.5 px-4 font-medium">السعر</th>
                <th className="py-3.5 px-6 font-medium text-left">حذف</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80">
              {paginatedProfiles.map((p) => (
                <tr
                  key={p.id}
                  className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                >
                  <td className="py-4 px-6">
                    <div className="font-semibold text-slate-900 dark:text-white">
                      {p.name}
                    </div>
                    {p.description && (
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 max-w-xs truncate">
                        {p.description}
                      </div>
                    )}
                  </td>
                  <td className="py-4 px-4 font-mono text-xs text-emerald-600 dark:text-emerald-400">
                    {p.routerProfileCode}
                  </td>
                  <td className="py-4 px-4 font-mono text-xs tabular-nums text-slate-800 dark:text-slate-200">
                    <span className="inline-flex items-center gap-1.5">
                      <Gauge className="w-3.5 h-3.5 text-slate-400" />
                      {p.rateLimit}
                    </span>
                  </td>
                  <td className="py-4 px-4 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    {p.burstLimit || '—'}
                  </td>
                  <td className="py-4 px-4 text-xs text-slate-700 dark:text-slate-300 tabular-nums">
                    <div>{p.validityLabel}</div>
                    <div className="font-mono text-slate-400 mt-0.5">
                      {p.dataLimitMb > 0 ? `${(p.dataLimitMb / 1024).toFixed(1)} GB` : 'مفتوح'}
                    </div>
                  </td>
                  <td className="py-4 px-4 font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">
                    {p.sharedUsers} جهاز
                  </td>
                  <td className="py-4 px-4 font-mono text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                    {p.price === 0 ? 'مجاني (إدارة)' : formatCurrency(p.price, company.currency)}
                  </td>
                  <td className="py-4 px-6 text-left">
                    <button
                      type="button"
                      onClick={() => deleteProfile(p.id)}
                      aria-label="حذف الباقة"
                      className="rounded-lg p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <PaginationBar
          totalItems={profiles.length}
          currentPage={safePage}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                إنشاء بروفايل سرعة وباقة جديدة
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    اسم الباقة للعملاء
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="باقة جيمينج 4 ساعات"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    اسم البروفايل في MikroTik
                  </label>
                  <input
                    required
                    value={form.routerProfileCode}
                    onChange={(e) => setForm({ ...form, routerProfileCode: e.target.value })}
                    placeholder="Cobra-4H-12M"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    السرعة (Download/Upload)
                  </label>
                  <input
                    required
                    value={form.rateLimit}
                    onChange={(e) => setForm({ ...form, rateLimit: e.target.value })}
                    placeholder="12M/3M"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    سعر الكارت ({company.currency})
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    مدة الصلاحية (تظهر على الكارت)
                  </label>
                  <input
                    value={form.validityLabel}
                    onChange={(e) => setForm({ ...form, validityLabel: e.target.value })}
                    placeholder="4 ساعات"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    صيغة وقت RouterOS (limit-uptime)
                  </label>
                  <input
                    value={form.uptimeLimit}
                    onChange={(e) => setForm({ ...form, uptimeLimit: e.target.value })}
                    placeholder="04:00:00"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    الكوتا بالميجابايت (0 = مفتوح)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.dataLimitMb}
                    onChange={(e) => setForm({ ...form, dataLimitMb: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    عدد الأجهزة المسموح بها
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={form.sharedUsers}
                    onChange={(e) => setForm({ ...form, sharedUsers: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  وصف مختصر
                </label>
                <input
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="وصف استخدام الباقة في الكافيه أو النادي"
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
                  {submitting ? 'جاري الإضافة...' : 'حفظ الباقة'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
