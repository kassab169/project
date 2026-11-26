'use client';

import React, { useState } from 'react';
import type { TrafficPoint } from '@/types/mikrotik';

interface TrafficChartProps {
  data: TrafficPoint[];
}

export const TrafficChart: React.FC<TrafficChartProps> = ({ data }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (!data.length) {
    return (
      <div className="h-64 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
        لا توجد بيانات ترافيك مسجلة حالياً
      </div>
    );
  }

  const width = 760;
  const height = 250;
  const padLeft = 46;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 34;

  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const maxMbps = Math.max(...data.map((d) => d.downloadMbps), 100) * 1.15;

  const xFor = (i: number) =>
    padLeft + (data.length === 1 ? innerW / 2 : (i / (data.length - 1)) * innerW);
  const yFor = (val: number) => padTop + innerH - (val / maxMbps) * innerH;

  const downloadPoints = data.map((d, i) => `${xFor(i)},${yFor(d.downloadMbps)}`).join(' ');
  const uploadPoints = data.map((d, i) => `${xFor(i)},${yFor(d.uploadMbps)}`).join(' ');

  const areaDownload = `${padLeft},${padTop + innerH} ${downloadPoints} ${xFor(data.length - 1)},${padTop + innerH}`;
  const gridSteps = [0, 0.25, 0.5, 0.75, 1];

  const activePoint = hoveredIdx !== null ? data[hoveredIdx] : null;

  return (
    <div className="relative w-full select-none">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-64 overflow-visible"
        onMouseLeave={() => setHoveredIdx(null)}
      >
        <defs>
          <linearGradient id="cobraDownGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#10B981" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {gridSteps.map((step) => {
          const val = Math.round(maxMbps * step);
          const y = yFor(val);
          return (
            <g key={step}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                className="stroke-slate-200 dark:stroke-slate-800"
                strokeDasharray="3 3"
                strokeWidth={1}
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 dark:fill-slate-500 text-[11px] font-mono"
              >
                {val}
              </text>
            </g>
          );
        })}

        <polygon points={areaDownload} fill="url(#cobraDownGrad)" />

        <polyline
          fill="none"
          stroke="#10B981"
          strokeWidth={2.25}
          strokeLinejoin="round"
          strokeLinecap="round"
          points={downloadPoints}
        />

        <polyline
          fill="none"
          stroke="#64748B"
          strokeWidth={1.75}
          strokeDasharray="4 4"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={uploadPoints}
        />

        {data.map((d, i) => {
          const x = xFor(i);
          const yDown = yFor(d.downloadMbps);
          const yUp = yFor(d.uploadMbps);
          const isHovered = hoveredIdx === i;

          return (
            <g key={d.time}>
              {isHovered && (
                <line
                  x1={x}
                  y1={padTop}
                  x2={x}
                  y2={padTop + innerH}
                  className="stroke-emerald-500/50"
                  strokeWidth={1}
                />
              )}
              <circle
                cx={x}
                cy={yDown}
                r={isHovered ? 5 : 3}
                className="fill-emerald-500 stroke-white dark:stroke-[#111827]"
                strokeWidth={1.5}
              />
              <circle
                cx={x}
                cy={yUp}
                r={isHovered ? 4 : 2.5}
                className="fill-slate-500 stroke-white dark:stroke-[#111827]"
                strokeWidth={1.5}
              />
              <text
                x={x}
                y={height - 8}
                textAnchor="middle"
                className="fill-slate-500 dark:fill-slate-400 text-[11px] font-mono"
              >
                {d.time}
              </text>
              <rect
                x={x - innerW / (data.length * 2)}
                y={padTop}
                width={innerW / data.length}
                height={innerH}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(i)}
              />
            </g>
          );
        })}
      </svg>

      {activePoint && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 dark:border-slate-800 pt-2.5 text-xs text-slate-600 dark:text-slate-300">
          <span className="font-mono font-medium text-slate-900 dark:text-slate-100">
            الساعة {activePoint.time}
          </span>
          <div className="flex items-center gap-4 font-mono tabular-nums">
            <span className="text-emerald-600 dark:text-emerald-400">
              التحميل: {activePoint.downloadMbps} Mbps
            </span>
            <span className="text-slate-500 dark:text-slate-400">
              الرفع: {activePoint.uploadMbps} Mbps
            </span>
            <span className="text-slate-700 dark:text-slate-200">
              المتصلين: {activePoint.activeUsers} جهاز
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
