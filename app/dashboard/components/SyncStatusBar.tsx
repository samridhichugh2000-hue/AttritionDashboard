"use client";

import { RefreshCw, History, X, CheckCircle, AlertCircle } from "lucide-react";
import { useState } from "react";
import { format, subMonths } from "date-fns";

interface SyncStatusBarProps {
  lastSyncedAt: number | null;
  autoSyncing?: boolean;
  onSyncComplete?: () => void;
}

function formatSyncTime(ts: number | null) {
  if (!ts) return "Never";
  const d = new Date(ts);
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  const timeStr = d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
  return isToday ? `Today ${timeStr}` : d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }) + " " + timeStr;
}

export function SyncStatusBar({ lastSyncedAt, autoSyncing = false, onSyncComplete }: SyncStatusBarProps) {
  const [syncing, setSyncing] = useState(false);
  const [bulkSyncing, setBulkSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [fromMonth, setFromMonth] = useState(format(subMonths(new Date(), 11), "yyyy-MM"));

  const showMsg = (msg: string, isError = false) => {
    if (isError) setError(msg);
    else setSuccess(msg);
    setTimeout(() => { setError(null); setSuccess(null); }, 4000);
  };

  const handleRefresh = async () => {
    setSyncing(true);
    setError(null);
    setSuccess(null);
    try {
      const now = new Date();
      const res = await fetch("/api/rms/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ year: now.getFullYear(), month: now.getMonth() + 1 }),
      });
      const data = await res.json();
      if (!res.ok) showMsg(data.error ?? "Sync failed", true);
      else { showMsg("Synced successfully."); onSyncComplete?.(); }
    } catch (e: any) {
      showMsg(e.message, true);
    } finally {
      setSyncing(false);
    }
  };

  const handleBulkSync = async () => {
    setBulkSyncing(true);
    setError(null);
    setSuccess(null);
    setShowHistoryModal(false);

    const [fy, fm] = fromMonth.split("-").map(Number);
    const now = new Date();
    const toYear = now.getFullYear();
    const toMonth = now.getMonth() + 1;

    try {
      const res = await fetch("/api/rms/sync/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fromYear: fy, fromMonth: fm, toYear, toMonth }),
      });
      const data = await res.json();
      if (!res.ok) {
        showMsg(data.error ?? "Bulk sync failed", true);
      } else {
        const errCount = data.errors?.length ?? 0;
        const syncCount = data.synced?.length ?? 0;
        if (errCount > 0) {
          showMsg(`Synced ${syncCount} months. ${errCount} failed.`, true);
        } else {
          showMsg(`${syncCount} months synced.`); onSyncComplete?.();
        }
      }
    } catch (e: any) {
      showMsg(e.message, true);
    } finally {
      setBulkSyncing(false);
    }
  };

  const isWorking = syncing || bulkSyncing || autoSyncing;

  return (
    <>
      <div className="flex items-center gap-3">
        {/* Status indicator */}
        <div className="hidden sm:flex items-center gap-1.5 text-xs text-gray-500">
          {isWorking ? (
            <>
              <div className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
              <span className="text-amber-600 font-medium">
                {bulkSyncing || autoSyncing ? "Syncing history…" : "Syncing…"}
              </span>
            </>
          ) : error ? (
            <>
              <AlertCircle className="h-3.5 w-3.5 text-red-500" />
              <span className="text-red-600 max-w-[200px] truncate">{error}</span>
            </>
          ) : success ? (
            <>
              <CheckCircle className="h-3.5 w-3.5 text-emerald-500" />
              <span className="text-emerald-600">{success}</span>
            </>
          ) : (
            <>
              <div className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              <span>Last sync: <span className="font-medium text-gray-600">{formatSyncTime(lastSyncedAt)}</span></span>
            </>
          )}
        </div>

        {/* Load History */}
        <button
          onClick={() => setShowHistoryModal(true)}
          disabled={isWorking}
          className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50 transition-colors shadow-sm"
        >
          <History className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Load History</span>
        </button>

        {/* Refresh */}
        <button
          onClick={handleRefresh}
          disabled={isWorking}
          className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors shadow-sm"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
          <span className="hidden sm:inline">{syncing ? "Syncing…" : "Refresh"}</span>
        </button>
      </div>

      {/* History modal */}
      {showHistoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl mx-4">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-base font-bold text-gray-900">Load Historical Data</h2>
                <p className="text-xs text-gray-500 mt-0.5">Sync all months from a start date to today</p>
              </div>
              <button onClick={() => setShowHistoryModal(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wide mb-2">Start Month</label>
              <input
                type="month"
                value={fromMonth}
                onChange={(e) => setFromMonth(e.target.value)}
                max={format(new Date(), "yyyy-MM")}
                className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setShowHistoryModal(false)}
                className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleBulkSync}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
              >
                Start Sync
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
