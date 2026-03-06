"use client";

import { TrendingDown, TrendingUp } from "lucide-react";

interface KPICardProps {
  label: string;
  value: number | null;
  previousValue: number | null;
  unit?: string;
  decimals?: number;
  icon: React.ReactNode;
  color: "rose" | "amber" | "indigo" | "emerald";
  monthLabel?: string;
}

const colorMap = {
  rose: {
    bg: "bg-rose-50",
    iconBg: "bg-rose-500",
    text: "text-rose-600",
    border: "border-rose-100",
    ring: "ring-rose-100",
  },
  amber: {
    bg: "bg-amber-50",
    iconBg: "bg-amber-500",
    text: "text-amber-600",
    border: "border-amber-100",
    ring: "ring-amber-100",
  },
  indigo: {
    bg: "bg-indigo-50",
    iconBg: "bg-indigo-500",
    text: "text-indigo-600",
    border: "border-indigo-100",
    ring: "ring-indigo-100",
  },
  emerald: {
    bg: "bg-emerald-50",
    iconBg: "bg-emerald-500",
    text: "text-emerald-600",
    border: "border-emerald-100",
    ring: "ring-emerald-100",
  },
};

export function KPICard({
  label,
  value,
  previousValue,
  unit = "%",
  decimals = 1,
  icon,
  color,
  monthLabel,
}: KPICardProps) {
  const c = colorMap[color];
  const delta = value !== null && previousValue !== null ? value - previousValue : null;
  const isImprovement = delta !== null && delta < 0 && unit === "%";
  const isWorse = delta !== null && delta > 0 && unit === "%";
  const isUp = delta !== null && delta > 0;
  const isDown = delta !== null && delta < 0;

  const formatValue = (v: number) =>
    unit === "%" ? `${v.toFixed(decimals)}%` : v.toLocaleString("en-IN");

  const formatDelta = (d: number) => {
    const sign = d > 0 ? "+" : "";
    if (unit === "%") return `${sign}${d.toFixed(decimals)}%`;
    return `${sign}${Math.round(d).toLocaleString("en-IN")}`;
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      {/* Colored top accent */}
      <div className={`h-1 ${c.iconBg}`} />

      <div className="p-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest">{label}</p>
            {monthLabel && <p className="text-[10px] text-gray-400 mt-0.5">{monthLabel}</p>}
          </div>
          <div className={`w-10 h-10 ${c.iconBg} rounded-xl flex items-center justify-center text-white shadow-sm`}>
            {icon}
          </div>
        </div>

        <div className="mt-3">
          <span className="text-3xl font-bold text-gray-900">
            {value !== null ? formatValue(value) : "—"}
          </span>
        </div>

        <div className="mt-3 flex items-center gap-2 pt-3 border-t border-gray-100">
          {delta !== null ? (
            <span
              className={`flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${
                isImprovement
                  ? "bg-emerald-50 text-emerald-700"
                  : isWorse
                  ? "bg-rose-50 text-rose-700"
                  : isUp
                  ? "bg-blue-50 text-blue-700"
                  : isDown
                  ? "bg-slate-50 text-slate-600"
                  : "bg-gray-50 text-gray-500"
              }`}
            >
              {isUp ? <TrendingUp className="h-3 w-3" /> : isDown ? <TrendingDown className="h-3 w-3" /> : null}
              {formatDelta(delta)} MoM
            </span>
          ) : (
            <span className="text-xs text-gray-400">No prior data</span>
          )}
          {previousValue !== null && (
            <span className="text-xs text-gray-400">Prev: {formatValue(previousValue)}</span>
          )}
        </div>
      </div>
    </div>
  );
}
