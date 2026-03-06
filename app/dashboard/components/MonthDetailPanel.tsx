"use client";

import { X } from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  LabelList,
} from "recharts";

const MONTH_NAMES = [
  "", "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

interface MonthRecord {
  year: number;
  month: number;
  opening_hc: number;
  new_joiners: number;
  exited_employees: number;
  voluntary_exits: number;
  involuntary_exits: number;
  pa_pip_exits: number;
  closing_hc: number;
  avg_hc: number;
  attrition_pct: number;
  voluntary_attrition_pct: number;
}

interface MonthDetailPanelProps {
  record: MonthRecord;
  previousRecord: MonthRecord | null;
  onClose: () => void;
}

const EXIT_COLORS = ["#6366f1", "#ef4444", "#f59e0b"];

const CustomPieLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, value, name }: any) => {
  const RADIAN = Math.PI / 180;
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);
  if (value === 0) return null;
  return (
    <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" fontSize={11} fontWeight={600}>
      {value}
    </text>
  );
};

const CustomPieTooltip = ({ active, payload }: any) => {
  if (!active || !payload?.length) return null;
  const item = payload[0];
  const total = item.payload.total;
  const pct = total > 0 ? ((item.value / total) * 100).toFixed(1) : "0";
  return (
    <div className="rounded-xl bg-white border border-gray-100 shadow-xl px-3 py-2 text-xs">
      <div className="flex items-center gap-2 mb-1">
        <span className="w-2.5 h-2.5 rounded-full" style={{ background: item.payload.fill }} />
        <span className="font-semibold text-gray-800">{item.name}</span>
      </div>
      <div className="text-gray-500">Count: <span className="font-bold text-gray-900">{item.value}</span></div>
      <div className="text-gray-500">Share: <span className="font-bold text-gray-900">{pct}%</span></div>
    </div>
  );
};

export function MonthDetailPanel({ record, previousRecord, onClose }: MonthDetailPanelProps) {
  const monthLabel = `${MONTH_NAMES[record.month]} ${record.year}`;
  const totalExits = record.exited_employees;

  // Exit breakdown donut data
  const exitBreakdown = [
    { name: "Voluntary", value: record.voluntary_exits, fill: "#6366f1", total: totalExits },
    { name: "Involuntary", value: record.involuntary_exits, fill: "#ef4444", total: totalExits },
    { name: "PA/PIP", value: record.pa_pip_exits, fill: "#f59e0b", total: totalExits },
  ].filter((d) => d.value > 0);

  // HC flow waterfall data — using stacked bar trick
  const flowData = [
    {
      name: "Opening HC",
      value: record.opening_hc,
      spacer: 0,
      fill: "#6366f1",
    },
    {
      name: `+${record.new_joiners} Joiners`,
      value: record.new_joiners,
      spacer: record.opening_hc,
      fill: "#10b981",
    },
    {
      name: `-${record.exited_employees} Exits`,
      value: record.exited_employees,
      spacer: record.opening_hc + record.new_joiners - record.exited_employees,
      fill: "#ef4444",
    },
    {
      name: "Closing HC",
      value: record.closing_hc,
      spacer: 0,
      fill: "#0f172a",
    },
  ];

  // Min domain for waterfall chart
  const minHC = Math.min(record.opening_hc, record.closing_hc);
  const domainMin = Math.max(0, minHC - Math.round(minHC * 0.05));
  const domainMax = record.opening_hc + record.new_joiners;

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      {/* Panel Header */}
      <div className="flex items-center justify-between bg-[#0f172a] px-5 py-4">
        <div>
          <h2 className="text-sm font-bold text-white">{monthLabel} &mdash; Detail View</h2>
          <p className="text-xs text-slate-400 mt-0.5">Exit breakdown, headcount flow &amp; month comparison</p>
        </div>
        <button
          onClick={onClose}
          className="text-slate-400 hover:text-white transition-colors p-1 rounded-lg hover:bg-white/10"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="p-5 space-y-5">
        {/* Top row: Donut + HC Flow */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

          {/* Exit Breakdown Donut */}
          <div className="rounded-xl border border-gray-100 bg-gray-50/50 p-4">
            <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wide mb-3">Exit Type Breakdown</h3>
            {totalExits === 0 ? (
              <div className="flex h-40 items-center justify-center text-gray-400 text-sm">No exits this month</div>
            ) : (
              <div className="flex items-center gap-4">
                <div className="flex-shrink-0" style={{ width: 160, height: 160 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={exitBreakdown}
                        cx="50%"
                        cy="50%"
                        innerRadius={42}
                        outerRadius={72}
                        paddingAngle={3}
                        dataKey="value"
                        labelLine={false}
                        label={<CustomPieLabel />}
                      >
                        {exitBreakdown.map((entry, i) => (
                          <Cell key={entry.name} fill={entry.fill} />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomPieTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex-1 space-y-2">
                  {/* Center label */}
                  <div className="text-center mb-1">
                    <span className="text-2xl font-bold text-gray-900">{totalExits}</span>
                    <p className="text-xs text-gray-400">total exits</p>
                  </div>
                  {exitBreakdown.map((item) => (
                    <div key={item.name} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: item.fill }} />
                        <span className="text-xs text-gray-600">{item.name}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-gray-800">{item.value}</span>
                        <span className="text-[10px] text-gray-400">
                          ({totalExits > 0 ? ((item.value / totalExits) * 100).toFixed(0) : 0}%)
                        </span>
                      </div>
                    </div>
                  ))}
                  <div className="pt-2 mt-2 border-t border-gray-200">
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Attrition %</span>
                      <span className="font-bold text-indigo-600">{record.attrition_pct.toFixed(1)}%</span>
                    </div>
                    <div className="flex justify-between text-xs mt-1">
                      <span className="text-gray-500">Avg HC</span>
                      <span className="font-bold text-gray-700">{record.avg_hc.toFixed(0)}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Headcount Flow Waterfall */}
          <div className="rounded-xl border border-gray-100 bg-gray-50/50 p-4">
            <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wide mb-3">Headcount Flow</h3>
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={flowData} margin={{ top: 16, right: 8, bottom: 4, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 9, fill: "#9ca3af" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[domainMin, domainMax + 20]}
                  tick={{ fontSize: 9, fill: "#9ca3af" }}
                  axisLine={false}
                  tickLine={false}
                  width={45}
                />
                {/* Invisible spacer bar */}
                <Bar dataKey="spacer" stackId="stack" fill="transparent" />
                {/* Visible value bar */}
                <Bar dataKey="value" stackId="stack" radius={[4, 4, 0, 0]}>
                  {flowData.map((entry, index) => (
                    <Cell key={index} fill={entry.fill} />
                  ))}
                  <LabelList
                    dataKey="value"
                    position="top"
                    style={{ fontSize: 10, fontWeight: 600, fill: "#374151" }}
                    formatter={(v) => Number(v).toLocaleString("en-IN")}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            {/* Net change summary */}
            <div className="mt-3 flex items-center justify-between rounded-lg bg-white border border-gray-200 px-3 py-2">
              <span className="text-xs text-gray-500">Net change</span>
              <span className={`text-sm font-bold ${record.closing_hc >= record.opening_hc ? "text-emerald-600" : "text-red-600"}`}>
                {record.closing_hc >= record.opening_hc ? "+" : ""}
                {(record.closing_hc - record.opening_hc).toLocaleString("en-IN")}
              </span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
