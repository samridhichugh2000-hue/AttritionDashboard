"use client";

import {
  LineChart,
  Line,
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
  attrition_pct: number;
  voluntary_attrition_pct: number;
  exited_employees: number;
  voluntary_exits: number;
  avg_hc: number;
  opening_hc: number;
  closing_hc: number;
  new_joiners: number;
}

interface AttritionTrendChartProps {
  data: MonthRecord[];
}

const MONTH_SHORT = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  const d = payload[0]?.payload;
  return (
    <div className="rounded-xl border border-gray-100 bg-white p-3 shadow-xl text-xs">
      <p className="font-bold text-gray-800 mb-2 pb-2 border-b border-gray-100">{label}</p>
      <div className="space-y-1.5">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-indigo-500 flex-shrink-0" />
          <span className="text-gray-500">Total Attrition:</span>
          <span className="font-semibold text-indigo-600 ml-auto">{d?.attrition_pct?.toFixed(1)}%</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-amber-500 flex-shrink-0" />
          <span className="text-gray-500">Voluntary:</span>
          <span className="font-semibold text-amber-600 ml-auto">{d?.voluntary_attrition_pct?.toFixed(1)}%</span>
        </div>
        <div className="pt-1.5 mt-1.5 border-t border-gray-100 space-y-1">
          <div className="flex justify-between gap-4">
            <span className="text-gray-400">Avg HC</span>
            <span className="font-medium">{d?.avg_hc?.toFixed(0)}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-gray-400">Total Exits</span>
            <span className="font-medium">{d?.exited_employees}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-gray-400">New Joiners</span>
            <span className="font-medium">{d?.new_joiners}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export function AttritionTrendChart({ data }: AttritionTrendChartProps) {
  const chartData = data.map((r) => ({
    ...r,
    label: `${MONTH_SHORT[r.month]} ${String(r.year).slice(2)}`,
  }));

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-gray-100">
        <h2 className="text-sm font-bold text-gray-800">Attrition Trend</h2>
        <p className="text-xs text-gray-400 mt-0.5">Monthly attrition & voluntary attrition %</p>
      </div>
      <div className="p-5">
        {chartData.length === 0 ? (
          <div className="flex h-48 items-center justify-center text-gray-400 text-sm">
            No data available
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={270}>
            <LineChart data={chartData} margin={{ top: 4, right: 8, bottom: 4, left: 0 }}>
              <defs>
                <linearGradient id="colorAttrition" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 10, fill: "#9ca3af" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v) => `${v}%`}
                domain={[0, "auto"]}
                tick={{ fontSize: 10, fill: "#9ca3af" }}
                axisLine={false}
                tickLine={false}
                width={38}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ stroke: "#e5e7eb", strokeWidth: 1 }} />
              <Legend
                wrapperStyle={{ fontSize: 11, paddingTop: 12 }}
                iconType="circle"
                iconSize={8}
              />
              <Line
                type="monotone"
                dataKey="attrition_pct"
                name="Attrition %"
                stroke="#6366f1"
                strokeWidth={2.5}
                dot={{ r: 3, fill: "#6366f1", strokeWidth: 0 }}
                activeDot={{ r: 5, fill: "#6366f1" }}
              />
              <Line
                type="monotone"
                dataKey="voluntary_attrition_pct"
                name="Voluntary %"
                stroke="#f59e0b"
                strokeWidth={2}
                dot={{ r: 3, fill: "#f59e0b", strokeWidth: 0 }}
                activeDot={{ r: 5, fill: "#f59e0b" }}
                strokeDasharray="5 3"
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
