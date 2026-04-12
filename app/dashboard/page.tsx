"use client";

import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { format, subMonths } from "date-fns";
import {
  LayoutDashboard,
  Users,
  UserMinus,
  UserPlus,
  TrendingDown,
  BarChart2,
  ChevronRight,
  Send,
} from "lucide-react";

import { KPICard } from "./components/KPICard";
import { SyncStatusBar } from "./components/SyncStatusBar";
import { HeadcountTable } from "./components/HeadcountTable";
import { AttritionTrendChart } from "./components/AttritionTrendChart";
import { VoluntaryChart } from "./components/VoluntaryChart";
import { DateRangePicker } from "./components/DateRangePicker";
import { EmployeeExitsSection } from "./components/EmployeeExitsSection";
import { SendReportModal } from "./components/SendReportModal";

const AUTO_SYNC_MONTHS_BACK = 12;

const MONTH_NAMES = ["","Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

export default function DashboardPage() {
  const [allRecords, setAllRecords] = useState<any[] | undefined>(undefined);
  const [showAllTime, setShowAllTime] = useState(false);
  const [autoSyncing, setAutoSyncing] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showSendReport, setShowSendReport] = useState(false);

  const defaultEnd = format(new Date(), "yyyy-MM");
  const defaultStart = format(subMonths(new Date(), 11), "yyyy-MM");
  const [startMonth, setStartMonth] = useState(defaultStart);
  const [endMonth, setEndMonth] = useState(defaultEnd);

  const autoSyncRan = useRef(false);

  const fetchRecords = useCallback(async () => {
    const res = await fetch("/api/headcount");
    const data = await res.json();
    setAllRecords(Array.isArray(data) ? data : []);
  }, []);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  useEffect(() => {
    if (allRecords === undefined) return;
    if (autoSyncRan.current) return;
    autoSyncRan.current = true;

    const now = new Date();
    const toYear = now.getFullYear();
    const toMonth = now.getMonth() + 1;

    if (allRecords.length === 0) {
      const from = subMonths(now, AUTO_SYNC_MONTHS_BACK - 1);
      const fromYear = from.getFullYear();
      const fromMonth = from.getMonth() + 1;

      setAutoSyncing(true);
      fetch("/api/rms/sync/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fromYear, fromMonth, toYear, toMonth }),
      }).finally(() => {
        setAutoSyncing(false);
        fetchRecords();
      });
    } else {
      fetch("/api/rms/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ year: toYear, month: toMonth }),
      }).then(() => fetchRecords());
    }
  }, [allRecords, fetchRecords]);

  const filteredRecords = useMemo(() => {
    if (!allRecords) return [];
    if (showAllTime) return allRecords;
    const [sy, sm] = startMonth.split("-").map(Number);
    const [ey, em] = endMonth.split("-").map(Number);
    return allRecords.filter((r: any) => {
      if (r.year < sy || (r.year === sy && r.month < sm)) return false;
      if (r.year > ey || (r.year === ey && r.month > em)) return false;
      return true;
    });
  }, [allRecords, showAllTime, startMonth, endMonth]);

  const currentRecord = allRecords && allRecords.length > 0 ? allRecords[allRecords.length - 1] : null;
  const previousRecord = allRecords && allRecords.length > 1 ? allRecords[allRecords.length - 2] : null;

  const lastSyncedAt = useMemo(() => {
    if (!allRecords || allRecords.length === 0) return null;
    const timestamps = allRecords.map((r: any) => r.rms_synced_at).filter((t: any): t is number => t !== null && t !== undefined);
    return timestamps.length > 0 ? Math.max(...timestamps) : null;
  }, [allRecords]);

  const isLoading = allRecords === undefined;

  const currentMonthLabel = currentRecord
    ? `${MONTH_NAMES[currentRecord.month]} ${currentRecord.year}`
    : format(new Date(), "MMM yyyy");

  return (
    <div className="flex min-h-screen bg-[#f0f2f5]">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 flex flex-col bg-[#0f172a] transition-all duration-300 ${
          sidebarOpen ? "w-56" : "w-16"
        }`}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-5 border-b border-white/10">
          <div className="flex-shrink-0 w-9 h-9 bg-indigo-500 rounded-xl flex items-center justify-center shadow-lg">
            <BarChart2 className="h-5 w-5 text-white" />
          </div>
          {sidebarOpen && (
            <div className="overflow-hidden">
              <p className="font-bold text-sm text-white leading-tight whitespace-nowrap">Attrition Analytics</p>
              <p className="text-[10px] text-slate-400 whitespace-nowrap">HR Intelligence</p>
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-3 space-y-1">
          <SidebarItem
            icon={<LayoutDashboard className="h-4.5 w-4.5" />}
            label="Dashboard"
            active
            collapsed={!sidebarOpen}
          />
        </nav>

        {/* Footer */}
        {sidebarOpen && (
          <div className="px-4 py-3 border-t border-white/10">
            <p className="text-[10px] text-slate-500 leading-relaxed">
              Koenig Solutions<br />Internal Use Only
            </p>
          </div>
        )}

        {/* Collapse toggle */}
        <button
          onClick={() => setSidebarOpen((v) => !v)}
          className="absolute -right-3 top-20 w-6 h-6 rounded-full bg-indigo-600 border-2 border-[#0f172a] flex items-center justify-center text-white hover:bg-indigo-500 transition-colors"
        >
          <ChevronRight className={`h-3 w-3 transition-transform ${sidebarOpen ? "rotate-180" : ""}`} />
        </button>
      </aside>

      {/* Main content */}
      <div className={`flex-1 flex flex-col transition-all duration-300 ${sidebarOpen ? "ml-56" : "ml-16"}`}>
        {/* Top header */}
        <header className="sticky top-0 z-20 bg-white border-b border-gray-200 shadow-sm">
          <div className="flex items-center justify-between px-6 py-3.5">
            <div>
              <h1 className="text-base font-bold text-gray-900">Dashboard</h1>
              <div className="flex items-center gap-1 text-xs text-gray-400 mt-0.5">
                <span>HR Analytics</span>
                <span>/</span>
                <span className="text-indigo-600 font-medium">Attrition Overview</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowSendReport(true)}
                className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 transition-colors shadow-sm"
              >
                <Send className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Send Report</span>
              </button>
              <SyncStatusBar
                lastSyncedAt={lastSyncedAt}
                autoSyncing={autoSyncing}
                onSyncComplete={fetchRecords}
              />
            </div>
          </div>
        </header>

        {/* Page body */}
        <main className="flex-1 p-6 space-y-6">
          {/* KPI Cards */}
          <div className="grid grid-cols-4 gap-4">
            <KPICard
              label="Total Attrition"
              value={currentRecord?.attrition_pct ?? null}
              previousValue={previousRecord?.attrition_pct ?? null}
              unit="%"
              icon={<UserMinus className="h-5 w-5" />}
              color="rose"
              monthLabel={currentMonthLabel}
            />
            <KPICard
              label="Voluntary Attrition"
              value={currentRecord?.voluntary_attrition_pct ?? null}
              previousValue={previousRecord?.voluntary_attrition_pct ?? null}
              unit="%"
              icon={<TrendingDown className="h-5 w-5" />}
              color="amber"
              monthLabel={currentMonthLabel}
            />
            <KPICard
              label="Closing Headcount"
              value={currentRecord?.closing_hc ?? null}
              previousValue={previousRecord?.closing_hc ?? null}
              unit=""
              decimals={0}
              icon={<Users className="h-5 w-5" />}
              color="indigo"
              monthLabel={currentMonthLabel}
            />
            <KPICard
              label="New Joiners"
              value={currentRecord?.new_joiners ?? null}
              previousValue={previousRecord?.new_joiners ?? null}
              unit=""
              decimals={0}
              icon={<UserPlus className="h-5 w-5" />}
              color="emerald"
              monthLabel={currentMonthLabel}
            />
          </div>

          {/* Date filter */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm px-4 py-3">
            <DateRangePicker
              showAllTime={showAllTime}
              onToggleAllTime={setShowAllTime}
              startMonth={startMonth}
              endMonth={endMonth}
              onStartChange={setStartMonth}
              onEndChange={setEndMonth}
            />
          </div>

          {isLoading || autoSyncing ? (
            <div className="flex h-64 flex-col items-center justify-center gap-3 text-gray-400 text-sm bg-white rounded-xl border border-gray-200 shadow-sm">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
              <p className="font-medium text-gray-500">
                {autoSyncing ? "Syncing data from RMS — this takes about a minute…" : "Loading data…"}
              </p>
            </div>
          ) : (
            <>
              {/* Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <AttritionTrendChart data={filteredRecords as any} />
                <VoluntaryChart data={filteredRecords as any} />
              </div>

              {/* Table */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h2 className="text-sm font-bold text-gray-800">Monthly Headcount Summary</h2>
                    <p className="text-xs text-gray-400 mt-0.5">
                      Click a month row to expand detail charts &bull; Click a value cell to override
                    </p>
                  </div>
                </div>
                <HeadcountTable
                  data={filteredRecords as any}
                  allRecords={allRecords as any}
                />
              </div>

              {/* Department-wise employee exits */}
              <EmployeeExitsSection />

            </>
          )}
        </main>
      </div>

      <SendReportModal open={showSendReport} onClose={() => setShowSendReport(false)} />
    </div>
  );
}

function SidebarItem({
  icon,
  label,
  active = false,
  collapsed = false,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  collapsed?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
        active
          ? "bg-indigo-600 text-white"
          : "text-slate-300 hover:bg-white/10 hover:text-white"
      } ${collapsed ? "justify-center" : ""}`}
      title={collapsed ? label : undefined}
    >
      <span className="flex-shrink-0">{icon}</span>
      {!collapsed && <span>{label}</span>}
    </button>
  );
}
