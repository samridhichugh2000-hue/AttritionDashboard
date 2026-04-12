"use client";

import { useState, useEffect, useMemo } from "react";
import { Search, Users, RefreshCw, ChevronLeft, ChevronRight } from "lucide-react";
import { format } from "date-fns";

interface EmployeeDirectoryRecord {
  empCode: number;
  name: string;
  designation: string;
  department: string;
  doj: string;
  dor: string;
  lwd: string;
  exitType: string;
  paPipStatus: string;
}

const PAGE_SIZE = 25;

const EXIT_TYPE_COLORS: Record<string, string> = {
  Voluntary: "bg-rose-100 text-rose-700",
  Involuntary: "bg-orange-100 text-orange-700",
};

function fmtDate(dateStr: string): string {
  if (!dateStr) return "—";
  try {
    return format(new Date(dateStr), "dd MMM yyyy");
  } catch {
    return dateStr;
  }
}

export function EmployeeDirectory() {
  const [records, setRecords] = useState<EmployeeDirectoryRecord[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("All");
  const [exitTypeFilter, setExitTypeFilter] = useState("All");
  const [yearFilter, setYearFilter] = useState("All");
  const [page, setPage] = useState(1);

  function load() {
    setLoading(true);
    setError(null);
    fetch("/api/employees/directory")
      .then((r) => r.json())
      .then((data) => {
        if (data.error) throw new Error(data.error);
        setRecords(Array.isArray(data) ? data : []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => { load(); }, []);

  const departments = useMemo(() => {
    if (!records) return [];
    return [...new Set(records.map((r) => r.department).filter(Boolean))].sort();
  }, [records]);

  const years = useMemo(() => {
    if (!records) return [];
    const yrs = new Set<number>();
    for (const r of records) {
      if (!r.lwd) continue;
      try { yrs.add(new Date(r.lwd).getFullYear()); } catch { /* skip */ }
    }
    return [...yrs].sort((a, b) => b - a);
  }, [records]);

  const filtered = useMemo(() => {
    if (!records) return [];
    return records.filter((r) => {
      if (search) {
        const q = search.toLowerCase();
        if (!r.name.toLowerCase().includes(q) && !String(r.empCode).includes(q) && !r.designation.toLowerCase().includes(q)) return false;
      }
      if (deptFilter !== "All" && r.department !== deptFilter) return false;
      if (exitTypeFilter !== "All" && r.exitType !== exitTypeFilter) return false;
      if (yearFilter !== "All") {
        try {
          if (new Date(r.lwd).getFullYear() !== Number(yearFilter)) return false;
        } catch { return false; }
      }
      return true;
    });
  }, [records, search, deptFilter, exitTypeFilter, yearFilter]);

  // Reset to page 1 on filter change
  useEffect(() => { setPage(1); }, [search, deptFilter, exitTypeFilter, yearFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const voluntaryCount = records?.filter((r) => r.exitType === "Voluntary").length ?? 0;
  const involuntaryCount = records?.filter((r) => r.exitType === "Involuntary").length ?? 0;

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <div className="flex-shrink-0 w-8 h-8 bg-indigo-50 rounded-lg flex items-center justify-center">
            <Users className="h-4 w-4 text-indigo-600" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-gray-800">Employee Directory</h2>
            <p className="text-[11px] text-gray-400 mt-0.5">All employee exit records across all time</p>
          </div>
        </div>
        <button
          onClick={load}
          disabled={loading}
          className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50 transition-colors shadow-sm"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Summary cards */}
      {records && (
        <div className="grid grid-cols-3 divide-x divide-gray-100 border-b border-gray-100">
          <SummaryCard label="Total Records" count={records.length} colorClass="text-indigo-600" />
          <SummaryCard label="Voluntary Exits" count={voluntaryCount} colorClass="text-rose-600" />
          <SummaryCard label="Involuntary Exits" count={involuntaryCount} colorClass="text-orange-600" />
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 px-5 py-3 border-b border-gray-100 bg-gray-50/50">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, emp code or designation…"
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
          />
        </div>
        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className="text-xs rounded-lg border border-gray-200 px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="All">All Departments</option>
          {departments.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
        <select
          value={exitTypeFilter}
          onChange={(e) => setExitTypeFilter(e.target.value)}
          className="text-xs rounded-lg border border-gray-200 px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="All">All Exit Types</option>
          <option value="Voluntary">Voluntary</option>
          <option value="Involuntary">Involuntary</option>
        </select>
        <select
          value={yearFilter}
          onChange={(e) => setYearFilter(e.target.value)}
          className="text-xs rounded-lg border border-gray-200 px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="All">All Years</option>
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
        {(search || deptFilter !== "All" || exitTypeFilter !== "All" || yearFilter !== "All") && (
          <button
            onClick={() => { setSearch(""); setDeptFilter("All"); setExitTypeFilter("All"); setYearFilter("All"); }}
            className="text-xs text-indigo-600 hover:text-indigo-800 font-medium transition-colors"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Table body */}
      <div className="min-h-[200px]">
        {loading && (
          <div className="flex flex-col items-center justify-center h-48 gap-2 text-gray-400">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
            <p className="text-xs">Loading employee directory…</p>
          </div>
        )}

        {error && (
          <div className="flex flex-col items-center justify-center h-48 gap-2 text-rose-500">
            <p className="text-xs font-medium">{error}</p>
          </div>
        )}

        {!loading && !error && records !== null && filtered.length === 0 && (
          <div className="flex items-center justify-center h-48 text-gray-400 text-sm">
            No records match the current filters.
          </div>
        )}

        {!loading && !error && paginated.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="px-4 py-2.5 text-left font-semibold text-gray-500 uppercase tracking-wide text-[10px]">Emp Code</th>
                  <th className="px-4 py-2.5 text-left font-semibold text-gray-500 uppercase tracking-wide text-[10px]">Name</th>
                  <th className="px-4 py-2.5 text-left font-semibold text-gray-500 uppercase tracking-wide text-[10px]">Designation</th>
                  <th className="px-4 py-2.5 text-left font-semibold text-gray-500 uppercase tracking-wide text-[10px]">Department</th>
                  <th className="px-4 py-2.5 text-left font-semibold text-gray-500 uppercase tracking-wide text-[10px]">DOJ</th>
                  <th className="px-4 py-2.5 text-left font-semibold text-gray-500 uppercase tracking-wide text-[10px]">DOR</th>
                  <th className="px-4 py-2.5 text-left font-semibold text-gray-500 uppercase tracking-wide text-[10px]">LWD</th>
                  <th className="px-4 py-2.5 text-left font-semibold text-gray-500 uppercase tracking-wide text-[10px]">Exit Type</th>
                  <th className="px-4 py-2.5 text-left font-semibold text-gray-500 uppercase tracking-wide text-[10px]">PA/PIP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {paginated.map((emp, i) => (
                  <tr key={`${emp.empCode}-${i}`} className="hover:bg-gray-50/70 transition-colors">
                    <td className="px-4 py-2.5 font-mono text-gray-500">{emp.empCode}</td>
                    <td className="px-4 py-2.5 font-medium text-gray-800 whitespace-nowrap">{emp.name}</td>
                    <td className="px-4 py-2.5 text-gray-600">{emp.designation || "—"}</td>
                    <td className="px-4 py-2.5">
                      <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-50 text-indigo-700">
                        {emp.department || "—"}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-gray-500 whitespace-nowrap">{fmtDate(emp.doj)}</td>
                    <td className="px-4 py-2.5 text-gray-500 whitespace-nowrap">{fmtDate(emp.dor)}</td>
                    <td className="px-4 py-2.5 text-gray-500 whitespace-nowrap">{fmtDate(emp.lwd)}</td>
                    <td className="px-4 py-2.5">
                      {emp.exitType ? (
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold ${EXIT_TYPE_COLORS[emp.exitType] ?? "bg-gray-100 text-gray-600"}`}>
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

      {/* Pagination footer */}
      {!loading && !error && filtered.length > 0 && (
        <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100 bg-gray-50/50">
          <p className="text-[11px] text-gray-400">
            Showing {((page - 1) * PAGE_SIZE) + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length.toLocaleString("en-IN")} records
            {filtered.length !== (records?.length ?? 0) ? ` (filtered from ${records?.length?.toLocaleString("en-IN")})` : ""}
          </p>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-200 hover:text-gray-600 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-xs text-gray-600 font-medium px-2">
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-200 hover:text-gray-600 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryCard({ label, count, colorClass }: { label: string; count: number; colorClass: string }) {
  return (
    <div className="px-5 py-3">
      <p className="text-[10px] text-gray-400 font-medium uppercase tracking-wide mb-1">{label}</p>
      <p className={`text-2xl font-bold ${colorClass}`}>{count.toLocaleString("en-IN")}</p>
    </div>
  );
}
