'use client';

import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { FileText, Printer, Receipt, X } from 'lucide-react';
import type {
  CompanySettings,
  HotspotProfile,
  SiteRouter,
  Voucher,
} from '@/types/mikrotik';

interface VoucherPrintModalProps {
  vouchers: Voucher[];
  site?: SiteRouter;
  profiles: HotspotProfile[];
  company: CompanySettings;
  onClose: () => void;
}

export const VoucherPrintModal: React.FC<VoucherPrintModalProps> = ({
  vouchers,
  site,
  profiles,
  company,
  onClose,
}) => {
  const [layoutMode, setLayoutMode] = useState<'a4' | 'thermal'>('a4');
  const [qrMap, setQrMap] = useState<Record<string, string>>({});
  const [imgError, setImgError] = useState(false);

  const companyLogoSrc = company.logoUrl?.trim() || '/images/cobra_emblem.jpg';

  useEffect(() => {
    setImgError(false);
  }, [companyLogoSrc]);

  const profileMap = new Map(profiles.map((p) => [p.id, p]));
  const printable = vouchers.slice(0, 48);

  useEffect(() => {
    let active = true;
    const domain = site?.hotspotDomain || company.dnsPortal || 'cobra.wifi';

    async function buildQRs() {
      const entries: Record<string, string> = {};
      for (const v of printable) {
        const loginUrl = `http://${domain}/login?username=${encodeURIComponent(v.code)}&password=${encodeURIComponent(v.code)}`;
        try {
          entries[v.id] = await QRCode.toDataURL(loginUrl, {
            width: 120,
            margin: 1,
            color: { dark: '#0f172a', light: '#ffffff' },
          });
        } catch {
          entries[v.id] = '';
        }
      }
      if (active) setQrMap(entries);
    }
    buildQRs();
    return () => {
      active = false;
    };
  }, [vouchers, site, company.dnsPortal]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 overflow-y-auto">
      <div className="w-full max-w-5xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        <div className="no-print flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 px-6 py-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              معاينة وطباعة الكروت ({printable.length} كارت)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {site ? `${site.name} · ${site.ssid}` : 'جميع المواقع'}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-900 p-1 border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setLayoutMode('a4')}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  layoutMode === 'a4'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                ورق A4 مقسم
              </button>
              <button
                type="button"
                onClick={() => setLayoutMode('thermal')}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  layoutMode === 'thermal'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Receipt className="w-3.5 h-3.5" />
                رول كاشير 80mm
              </button>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="flex items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              طباعة الآن
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto bg-slate-100 dark:bg-[#0B0F17] p-6">
          {layoutMode === 'a4' ? (
            <div className="mx-auto max-w-4xl bg-white text-slate-900 p-6 rounded-lg border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {printable.map((v) => {
                const prof = profileMap.get(v.profileId);
                return (
                  <div
                    key={v.id}
                    className="border border-dashed border-slate-300 rounded-lg p-3 flex flex-col justify-between gap-2 bg-white break-inside-avoid"
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {!imgError ? (
                          <img
                            src={companyLogoSrc}
                            alt={company.englishName}
                            referrerPolicy="no-referrer"
                            onError={() => setImgError(true)}
                            className="w-7 h-7 rounded object-contain shrink-0"
                          />
                        ) : (
                          <div className="w-7 h-7 rounded bg-slate-900 text-emerald-400 flex items-center justify-center text-xs font-bold shrink-0">
                            C
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="text-[11px] font-bold text-slate-900 truncate">
                            {site?.name || company.companyName}
                          </div>
                          <div className="text-[10px] text-slate-500 truncate">
                            {prof?.name || 'باقة إنترنت'}
                          </div>
                        </div>
                      </div>
                      <span className="text-xs font-bold font-mono tabular-nums text-emerald-700 shrink-0">
                        {v.price} {company.currency}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 py-1">
                      <div className="flex-1 min-w-0">
                        <div className="text-[10px] text-slate-500">كود الدخول (Voucher)</div>
                        <div className="text-base font-bold font-mono tracking-wider text-slate-950 select-all">
                          {v.code}
                        </div>
                        <div className="text-[10px] text-slate-500 mt-1">
                          المدة: {prof?.validityLabel || '—'} · السرعة: {prof?.rateLimit || '—'}
                        </div>
                      </div>
                      {qrMap[v.id] && (
                        <img
                          src={qrMap[v.id]}
                          alt={`QR ${v.code}`}
                          className="w-14 h-14 border border-slate-200 rounded p-0.5 shrink-0"
                        />
                      )}
                    </div>

                    <div className="text-[9px] text-slate-400 border-t border-slate-100 pt-1.5 flex items-center justify-between">
                      <span>Wi-Fi: {site?.ssid || 'Cobra_WiFi'}</span>
                      <span className="font-mono">{site?.hotspotDomain || company.dnsPortal}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="mx-auto w-[310px] bg-white text-slate-900 p-4 border border-slate-300 space-y-4">
              {printable.slice(0, 12).map((v) => {
                const prof = profileMap.get(v.profileId);
                return (
                  <div
                    key={v.id}
                    className="border-b-2 border-dashed border-slate-300 pb-4 text-center space-y-2 break-inside-avoid"
                  >
                    <div className="text-sm font-bold">{company.companyName}</div>
                    <div className="text-xs text-slate-600">{site?.name || 'نقطة بيع كوبرا'}</div>
                    <div className="border border-slate-900 rounded py-2 px-3 my-2">
                      <div className="text-[10px] text-slate-500">رمز الدخول للإنترنت</div>
                      <div className="text-xl font-bold font-mono tracking-widest mt-0.5">
                        {v.code}
                      </div>
                    </div>
                    {qrMap[v.id] && (
                      <img
                        src={qrMap[v.id]}
                        alt={`QR ${v.code}`}
                        className="w-24 h-24 mx-auto"
                      />
                    )}
                    <div className="text-[11px] text-slate-700 font-mono">
                      {prof?.validityLabel} · {prof?.rateLimit} · {v.price} {company.currency}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      اتصل بشبكة {site?.ssid || 'Cobra_WiFi'} وافتح {site?.hotspotDomain || company.dnsPortal}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
