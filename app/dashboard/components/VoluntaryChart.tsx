"use client";

import { useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

interface MonthRecord {
  year: number;
  month: number;
  voluntary_exits: number;
  involuntary_exits: number;
  pa_pip_exits: number;
  avg_hc: number;
  voluntary_attrition_pct: number;
}

interface VoluntaryChartProps {
  data: MonthRecord[];
}

const MONTH_SHORT = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const CustomTooltip = ({ active, payload, label, view }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-gray-100 bg-white p-3 shadow-xl text-xs">
      <p className="font-bold text-gray-800 mb-2 pb-2 border-b border-gray-100">{label}</p>
      <div className="space-y-1.5">
        {payload.map((p: any) => (
          <div key={p.dataKey} className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: p.fill }} />
            <span className="text-gray-500">{p.name}:</span>
            <span className="font-semibold ml-auto" style={{ color: p.fill }}>
              {view === "percent" ? `${Number(p.value).toFixed(1)}%` : p.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export function VoluntaryChart({ data }: VoluntaryChartProps) {
  const [view, setView] = useState<"count" | "percent">("count");

  const chartData = data.map((r) => ({
    label: `${MONTH_SHORT[r.month]} ${String(r.year).slice(2)}`,
    Voluntary: view === "count" ? r.voluntary_exits : r.avg_hc > 0 ? +((r.voluntary_exits * 100) / r.avg_hc).toFixed(1) : 0,
    Involuntary: view === "count" ? r.involuntary_exits : r.avg_hc > 0 ? +((r.involuntary_exits * 100) / r.avg_hc).toFixed(1) : 0,
    "PA/PIP": view === "count" ? r.pa_pip_exits : r.avg_hc > 0 ? +((r.pa_pip_exits * 100) / r.avg_hc).toFixed(1) : 0,
  }));

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-bold text-gray-800">Exit Breakdown</h2>
          <p className="text-xs text-gray-400 mt-0.5">Voluntary, involuntary & PA/PIP exits</p>
        </div>
        <div className="flex rounded-lg border border-gray-200 overflow-hidden text-xs">
          <button
            onClick={() => setView("count")}
            className={`px-3 py-1.5 font-medium transition-colors ${
              view === "count" ? "bg-indigo-600 text-white" : "bg-white text-gray-600 hover:bg-gray-50"
            }`}
          >
            Count
          </button>
          <button
            onClick={() => setView("percent")}
            className={`px-3 py-1.5 font-medium transition-colors ${
              view === "percent" ? "bg-indigo-600 text-white" : "bg-white text-gray-600 hover:bg-gray-50"
            }`}
          >
            %
          </button>
        </div>
      </div>

      <div className="p-5">
        {chartData.length === 0 ? (
          <div className="flex h-48 items-center justify-center text-gray-400 text-sm">
            No data available
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={270}>
            <BarChart data={chartData} margin={{ top: 4, right: 8, bottom: 4, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 10, fill: "#9ca3af" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v) => view === "percent" ? `${v}%` : String(v)}
                tick={{ fontSize: 10, fill: "#9ca3af" }}
                axisLine={false}
                tickLine={false}
                width={38}
              />
              <Tooltip content={<CustomTooltip view={view} />} cursor={{ fill: "#f9fafb" }} />
              <Legend wrapperStyle={{ fontSize: 11, paddingTop: 12 }} iconType="circle" iconSize={8} />
              <Bar dataKey="Voluntary" stackId="exits" fill="#6366f1" />
              <Bar dataKey="Involuntary" stackId="exits" fill="#ef4444" />
              <Bar dataKey="PA/PIP" stackId="exits" fill="#f59e0b" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
