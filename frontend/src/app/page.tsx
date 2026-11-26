'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertTriangle,
  ArrowUpLeft,
  CheckCircle2,
  Router,
  Ticket,
  Users,
  WifiOff,
} from 'lucide-react';
import { useCobra } from '@/context/CobraContext';
import type { SiteRouter } from '@/types/mikrotik';
import { formatCurrency } from '@/utils/mikrotikScripts';
import { TrafficChart } from '@/components/TrafficChart';
import { PaginationBar } from '@/components/PaginationBar';

export default function OverviewPage() {
  const { db, pingSite, pingingId, hasPermission } = useCobra();
  const canManageSites = hasPermission('sites.manage');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  if (!db) return null;

  const paginatedSites = db.sites.slice((page - 1) * pageSize, page * pageSize);
  const onlineSites = db.sites.filter((s) => s.status === 'online').length;
  const totalActiveUsers = db.sites.reduce((acc, s) => acc + s.activeUsers, 0);
  const totalRxMbps = db.sites.reduce((acc, s) => acc + s.rxMbps, 0);
  const totalTxMbps = db.sites.reduce((acc, s) => acc + s.txMbps, 0);
  const totalSettlementRevenue = db.settlements.reduce((acc, r) => acc + r.grossSales, 0);
  const cobraNetRevenue = db.settlements.reduce((acc, r) => acc + r.cobraShare, 0);
  const unusedVouchersCount = db.vouchers.filter((v) => v.status === 'unused').length;

  const renderStatus = (status: SiteRouter['status']) => {
    if (status === 'online') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="w-3.5 h-3.5" />
          متصل
        </span>
      );
    }
    if (status === 'warning') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-600 dark:text-amber-400">
          <AlertTriangle className="w-3.5 h-3.5" />
          ضغط مرتفع
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
        <WifiOff className="w-3.5 h-3.5" />
        غير متصل
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* 4-Column Flat KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#111827] divide-y sm:divide-y-0 sm:divide-x sm:divide-x-reverse divide-slate-200 dark:divide-slate-800 overflow-hidden">
        <div className="p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>المستخدمين النشطين الآن</span>
            <Users className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2.5 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {totalActiveUsers}
          </div>
          <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            موزعين على {db.sites.length} مواقع تشغيلية
          </div>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>ترافيك خطوط الأماكن المحلية</span>
            <Activity className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2.5 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {totalRxMbps.toFixed(1)}{' '}
            <span className="text-sm font-normal text-slate-400">Mbps</span>
          </div>
          <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            رفع: {totalTxMbps.toFixed(1)} Mbps · عبر إنترنت كل مكان
          </div>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>إيرادات التسويات وصافي كوبرا</span>
            <Ticket className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2.5 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {formatCurrency(cobraNetRevenue, db.settings.currency)}
          </div>
          <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            إجمالي المبيعات {formatCurrency(totalSettlementRevenue, db.settings.currency)} ·{' '}
            {unusedVouchersCount} كارت جاهز
          </div>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>حالة راوترات ميكروتك</span>
            <Router className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2.5 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {onlineSites} / {db.sites.length}
          </div>
          <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            استقرار الربط عبر RouterOS API
          </div>
        </div>
      </div>

      {/* Main Analytics + Site Capacity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                استهلاك خطوط الإنترنت المحلية للمواقع (24 ساعة)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                مراقبة ضغط الخطوط المحلية في الكافيهات والنوادي (الإدارة عن بُعد فقط — بدون سحب ترافيك من السيرفر)
              </p>
            </div>
            <div className="flex items-center gap-5 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-2">
                <span className="w-3 h-0.5 bg-emerald-500 inline-block" />
                التحميل (Download)
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="w-3 h-0.5 bg-slate-500 inline-block" />
                الرفع (Upload)
              </span>
            </div>
          </div>
          <TrafficChart data={db.trafficHistory} />
        </div>

        <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                حمل خط الإنترنت المحلي لكل مكان
              </h2>
              <Link
                href="/sites"
                className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
              >
                إدارة الكل
                <ArrowUpLeft className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="space-y-4">
              {db.sites.map((site) => {
                const loadPct = Math.min(
                  100,
                  Math.round((site.rxMbps / Math.max(site.wanLimitMbps, 1)) * 100),
                );
                return (
                  <div key={site.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                        {site.name}
                      </span>
                      <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                        {site.rxMbps} / {site.wanLimitMbps} Mbps
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          loadPct > 85 ? 'bg-amber-500' : 'bg-emerald-500'
                        }`}
                        style={{ width: `${loadPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
            <Link
              href="/vouchers"
              className="flex-1 text-center rounded-lg bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap transition-colors"
            >
              إصدار كروت جديدة
            </Link>
            <Link
              href="/sessions"
              className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap transition-colors"
            >
              الجلسات النشطة
            </Link>
          </div>
        </div>
      </div>

      {/* Router Status Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              ملخص حالة راوترات الكافيهات والنوادي
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              مراقبة المعالج والذاكرة والاتصال المباشر بكل راوتر MikroTik
            </p>
          </div>
          {canManageSites && (
            <Link
              href="/sites"
              className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-emerald-500 whitespace-nowrap"
            >
              إضافة راوتر جديد +
            </Link>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <th className="py-3 px-6 font-medium">الموقع / الفرع</th>
                <th className="py-3 px-4 font-medium">الموديل و IP</th>
                <th className="py-3 px-4 font-medium">الحالة</th>
                <th className="py-3 px-4 font-medium">المتصلين</th>
                <th className="py-3 px-4 font-medium">CPU · RAM</th>
                <th className="py-3 px-4 font-medium">مدة التشغيل</th>
                {canManageSites && (
                  <th className="py-3 px-6 font-medium text-left">إجراء</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80">
              {paginatedSites.map((site) => (
                <tr
                  key={site.id}
                  className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <td className="py-3.5 px-6">
                    <div className="font-semibold text-slate-900 dark:text-white">
                      {site.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {site.city} · {site.ssid}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs tabular-nums">
                    <div className="text-slate-800 dark:text-slate-200">{site.routerModel}</div>
                    <div className="text-slate-500 dark:text-slate-400">
                      {site.hostIp}:{site.apiPort}
                    </div>
                  </td>
                  <td className="py-3.5 px-4">{renderStatus(site.status)}</td>
                  <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-slate-800 dark:text-slate-200">
                    {site.activeUsers} / {site.maxUsers}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                    {site.cpuLoad}% · {site.memoryUsage}%
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {site.uptime}
                  </td>
                  {canManageSites && (
                    <td className="py-3.5 px-6 text-left">
                      <button
                        type="button"
                        disabled={pingingId === site.id}
                        onClick={() => pingSite(site.id)}
                        className="rounded-md border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-emerald-500/60 hover:text-emerald-600 dark:hover:text-emerald-400 whitespace-nowrap transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {pingingId === site.id ? 'جاري الفحص...' : 'فحص API'}
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <PaginationBar
          totalItems={db.sites.length}
          currentPage={page}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </div>
    </div>
  );
}
