'use client';

import React, { useState } from 'react';
import { Laptop, ShieldAlert, ShieldCheck, UserX } from 'lucide-react';
import { useCobra } from '@/context/CobraContext';
import { formatBytes, formatDuration } from '@/utils/mikrotikScripts';
import { PaginationBar } from '@/components/PaginationBar';

export default function SessionsPage() {
  const { db, kickSession, toggleBlockSession } = useCobra();
  const [siteFilter, setSiteFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  if (!db) return null;

  const { sessions, sites } = db;
  const siteMap = new Map(sites.map((s) => [s.id, s]));

  const filtered = sessions.filter((s) => {
    const matchSite = siteFilter === 'all' || s.siteId === siteFilter;
    const q = search.trim().toLowerCase();
    const matchQ =
      !q ||
      s.username.toLowerCase().includes(q) ||
      s.ipAddress.includes(q) ||
      s.macAddress.toLowerCase().includes(q) ||
      s.deviceName.toLowerCase().includes(q);
    return matchSite && matchQ;
  });

  const safePage = Math.min(page, Math.max(1, Math.ceil(filtered.length / pageSize)));
  const paginatedSessions = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="بحث بالكود، IP، أو MAC Address..."
            className="w-64 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] px-3.5 py-2 text-xs font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
          />
          <select
            value={siteFilter}
            onChange={(e) => {
              setSiteFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] px-3 py-2 text-xs text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
          >
            <option value="all">جميع المواقع ({sessions.length})</option>
            {sites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          إجمالي الجلسات المعروضة:{' '}
          <span className="font-mono font-bold text-slate-900 dark:text-white">
            {filtered.length}
          </span>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <Laptop className="w-8 h-8 text-slate-400 mx-auto mb-3" />
            <div className="text-sm font-semibold text-slate-900 dark:text-white">
              لا توجد جلسات نشطة مطابقة
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              عند تسجيل دخول أي عميل بالكارت عبر الهوتسبوت سيظهر هنا فوراً
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                    <th className="py-3.5 px-6 font-medium">الكود / المستخدم</th>
                    <th className="py-3.5 px-4 font-medium">الموقع والباقة</th>
                    <th className="py-3.5 px-4 font-medium">الجهاز · MAC · IP</th>
                    <th className="py-3.5 px-4 font-medium">مدة الاتصال / المتبقي</th>
                    <th className="py-3.5 px-4 font-medium">السحب اللحظي</th>
                    <th className="py-3.5 px-4 font-medium">الاستهلاك</th>
                    <th className="py-3.5 px-6 font-medium text-left">تحكم</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80">
                  {paginatedSessions.map((sess) => {
                    const site = siteMap.get(sess.siteId);
                    return (
                      <tr
                        key={sess.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                      >
                        <td className="py-3.5 px-6">
                          <div className="font-mono font-semibold text-slate-900 dark:text-white">
                            {sess.username}
                          </div>
                          {sess.blocked && (
                            <div className="mt-0.5 text-xs text-rose-500 font-medium">
                              MAC محظور مؤقتاً
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-xs">
                          <div className="text-slate-800 dark:text-slate-200 font-medium">
                            {site?.name || sess.siteId}
                          </div>
                          <div className="font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                            {sess.profileName}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs">
                          <div className="text-slate-800 dark:text-slate-200">{sess.deviceName}</div>
                          <div className="font-mono text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                            {sess.ipAddress} · {sess.macAddress}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs tabular-nums">
                          <div className="text-slate-800 dark:text-slate-200">
                            {formatDuration(sess.uptimeSec)}
                          </div>
                          <div className="text-emerald-600 dark:text-emerald-400 mt-0.5">
                            متبقي {formatDuration(sess.remainingSec)}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">
                          ↓ {(sess.rxRateKbps / 1000).toFixed(1)}M / ↑{' '}
                          {(sess.txRateKbps / 1000).toFixed(1)}M
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">
                          {formatBytes(sess.rxBytes + sess.txBytes)}
                        </td>
                        <td className="py-3.5 px-6 text-left">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => toggleBlockSession(sess.id)}
                              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap cursor-pointer ${
                                sess.blocked
                                  ? 'border-emerald-500/40 text-emerald-500 hover:bg-emerald-500/10'
                                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-amber-500'
                              }`}
                            >
                              {sess.blocked ? (
                                <>
                                  <ShieldCheck className="w-3.5 h-3.5" />
                                  فك الحظر
                                </>
                              ) : (
                                <>
                                  <ShieldAlert className="w-3.5 h-3.5" />
                                  حظر MAC
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => kickSession(sess.id)}
                              className="inline-flex items-center gap-1 rounded-md border border-rose-500/30 px-2.5 py-1 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 whitespace-nowrap cursor-pointer"
                            >
                              <UserX className="w-3.5 h-3.5" />
                              فصل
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
              totalItems={filtered.length}
              currentPage={safePage}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
            />
          </>
        )}
      </div>
    </div>
  );
}
