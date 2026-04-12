"use client";

import { useState, useEffect, useMemo } from "react";
import { Users, ChevronLeft, ChevronRight, Loader2, AlertCircle } from "lucide-react";
import { format } from "date-fns";

type Department = "Sales" | "Training Delivery Inhouse" | "Other";

interface EmployeeExitRecord {
  empCode: number;
  name: string;
  designation: string;
  department: Department;
  doj: string;
  dor: string;
  lwd: string;
  exitType: string;
  paPipStatus: string;
}

const MONTH_NAMES = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const DEPT_TABS: Array<{ key: Department | "All"; label: string; color: string }> = [
  { key: "All", label: "All", color: "indigo" },
  { key: "Sales", label: "Sales", color: "emerald" },
  { key: "Training Delivery Inhouse", label: "Training Delivery Inhouse", color: "amber" },
  { key: "Other", label: "Other", color: "slate" },
];

const DEPT_COLORS: Record<Department, string> = {
  Sales: "bg-emerald-100 text-emerald-700",
  "Training Delivery Inhouse": "bg-amber-100 text-amber-700",
  Other: "bg-slate-100 text-slate-600",
};

const EXIT_TYPE_COLORS: Record<string, string> = {
  Voluntary: "bg-rose-100 text-rose-700",
  Involuntary: "bg-orange-100 text-orange-700",
};

function fmt(dateStr: string): string {
  if (!dateStr) return "—";
  try {
    return format(new Date(dateStr), "dd MMM yyyy");
  } catch {
    return dateStr;
  }
}

export function EmployeeExitsSection() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [activeTab, setActiveTab] = useState<Department | "All">("All");
  const [records, setRecords] = useState<EmployeeExitRecord[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    setRecords(null);
    fetch(`/api/employees?year=${year}&month=${month}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.error) throw new Error(data.error);
        setRecords(Array.isArray(data) ? data : []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [year, month]);

  function prevMonth() {
    if (month === 1) { setMonth(12); setYear((y) => y - 1); }
    else setMonth((m) => m - 1);
  }
  function nextMonth() {
    const n = new Date();
    if (year > n.getFullYear() || (year === n.getFullYear() && month >= n.getMonth() + 1)) return;
    if (month === 12) { setMonth(1); setYear((y) => y + 1); }
    else setMonth((m) => m + 1);
  }

  const isCurrentMonth = year === now.getFullYear() && month === now.getMonth() + 1;

  const deptCounts = useMemo(() => {
    if (!records) return {} as Record<string, number>;
    const counts: Record<string, number> = { Sales: 0, "Training Delivery Inhouse": 0, Other: 0 };
    for (const r of records) counts[r.department] = (counts[r.department] ?? 0) + 1;
    return counts;
  }, [records]);

  const filtered = useMemo(() => {
    if (!records) return [];
    if (activeTab === "All") return records;
    return records.filter((r) => r.department === activeTab);
  }, [records, activeTab]);

  const total = records?.length ?? 0;

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <div className="flex-shrink-0 w-8 h-8 bg-indigo-50 rounded-lg flex items-center justify-center">
            <Users className="h-4 w-4 text-indigo-600" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-gray-800">Employee Exits — Department View</h2>
            <p className="text-[11px] text-gray-400 mt-0.5">Individual exit records by department</p>
          </div>
        </div>

        {/* Month navigator */}
        <div className="flex items-center gap-1">
          <button
            onClick={prevMonth}
            className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-sm font-semibold text-gray-700 w-24 text-center">
            {MONTH_NAMES[month]} {year}
          </span>
          <button
            onClick={nextMonth}
            disabled={isCurrentMonth}
            className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Department summary cards */}
      {records && (
        <div className="grid grid-cols-4 divide-x divide-gray-100 border-b border-gray-100">
          <SummaryCard
            label="Total Exits"
            count={total}
            pct={null}
            colorClass="text-indigo-600"
          />
          <SummaryCard
            label="Sales"
            count={deptCounts["Sales"] ?? 0}
            pct={total > 0 ? ((deptCounts["Sales"] ?? 0) / total) * 100 : 0}
            colorClass="text-emerald-600"
          />
          <SummaryCard
            label="Training Delivery Inhouse"
            count={deptCounts["Training Delivery Inhouse"] ?? 0}
            pct={total > 0 ? ((deptCounts["Training Delivery Inhouse"] ?? 0) / total) * 100 : 0}
            colorClass="text-amber-600"
          />
          <SummaryCard
            label="Other"
            count={deptCounts["Other"] ?? 0}
            pct={total > 0 ? ((deptCounts["Other"] ?? 0) / total) * 100 : 0}
            colorClass="text-slate-600"
          />
        </div>
      )}

      {/* Department tabs */}
      <div className="flex gap-1 px-4 pt-3 pb-0 border-b border-gray-100">
        {DEPT_TABS.map((tab) => {
          const count =
            tab.key === "All"
              ? total
              : (deptCounts[tab.key as Department] ?? 0);
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition-colors ${
                isActive
                  ? "border-indigo-500 text-indigo-600 bg-indigo-50/50"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50"
              }`}
            >
              {tab.label}
              {records !== null && (
                <span
                  className={`inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold ${
                    isActive ? "bg-indigo-100 text-indigo-700" : "bg-gray-100 text-gray-500"
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Body */}
      <div className="min-h-[200px]">
        {loading && (
          <div className="flex flex-col items-center justify-center h-48 gap-2 text-gray-400">
            <Loader2 className="h-6 w-6 animate-spin text-indigo-400" />
            <p className="text-xs">Fetching employee exits…</p>
          </div>
        )}

        {error && (
          <div className="flex flex-col items-center justify-center h-48 gap-2 text-rose-500">
            <AlertCircle className="h-5 w-5" />
            <p className="text-xs font-medium">{error}</p>
          </div>
        )}

        {!loading && !error && records !== null && filtered.length === 0 && (
          <div className="flex items-center justify-center h-48 text-gray-400 text-sm">
            No exit records found for {MONTH_NAMES[month]} {year}
            {activeTab !== "All" ? ` in ${activeTab}` : ""}.
          </div>
        )}

        {!loading && !error && filtered.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="px-4 py-2.5 text-left font-semibold text-gray-500 uppercase tracking-wide text-[10px]">Emp Code</th>
                  <th className="px-4 py-2.5 text-left font-semibold text-gray-500 uppercase tracking-wide text-[10px]">Name</th>
                  <th className="px-4 py-2.5 text-left font-semibold text-gray-500 uppercase tracking-wide text-[10px]">Designation</th>
                  <th className="px-4 py-2.5 text-left font-semibold text-gray-500 uppercase tracking-wide text-[10px]">Department</th>
                  <th className="px-4 py-2.5 text-left font-semibold text-gray-500 uppercase tracking-wide text-[10px]">DOJ</th>
                  <th className="px-4 py-2.5 text-left font-semibold text-gray-500 uppercase tracking-wide text-[10px]">LWD</th>
                  <th className="px-4 py-2.5 text-left font-semibold text-gray-500 uppercase tracking-wide text-[10px]">Exit Type</th>
                  <th className="px-4 py-2.5 text-left font-semibold text-gray-500 uppercase tracking-wide text-[10px]">PA/PIP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map((emp, i) => (
                  <tr key={`${emp.empCode}-${i}`} className="hover:bg-gray-50/70 transition-colors">
                    <td className="px-4 py-2.5 font-mono text-gray-500">{emp.empCode}</td>
                    <td className="px-4 py-2.5 font-medium text-gray-800">{emp.name}</td>
                    <td className="px-4 py-2.5 text-gray-600">{emp.designation}</td>
                    <td className="px-4 py-2.5">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold ${DEPT_COLORS[emp.department]}`}>
                        {emp.department}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-gray-500 whitespace-nowrap">{fmt(emp.doj)}</td>
                    <td className="px-4 py-2.5 text-gray-500 whitespace-nowrap">{fmt(emp.lwd)}</td>
                    <td className="px-4 py-2.5">
                      {emp.exitType ? (
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            EXIT_TYPE_COLORS[emp.exitType] ?? "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {emp.exitType}
                        </span>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-gray-500">{emp.paPipStatus || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Footer */}
      {!loading && !error && records !== null && filtered.length > 0 && (
        <div className="px-4 py-2.5 border-t border-gray-100 bg-gray-50/50">
          <p className="text-[11px] text-gray-400">
            Showing {filtered.length} of {total} exit{total !== 1 ? "s" : ""} for {MONTH_NAMES[month]} {year}
            {activeTab !== "All" ? ` · Filtered: ${activeTab}` : ""}
          </p>
        </div>
      )}
    </div>
  );
}

function SummaryCard({
  label,
  count,
  pct,
  colorClass,
}: {
  label: string;
  count: number;
  pct: number | null;
  colorClass: string;
}) {
  return (
    <div className="px-5 py-3">
      <p className="text-[10px] text-gray-400 font-medium uppercase tracking-wide mb-1">{label}</p>
      <p className={`text-2xl font-bold ${colorClass}`}>{count}</p>
      {pct !== null && (
        <p className="text-[11px] text-gray-400 mt-0.5">{pct.toFixed(1)}% of total exits</p>
      )}
    </div>
  );
}
