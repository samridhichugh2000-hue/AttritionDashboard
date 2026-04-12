"use client";

import { useEffect, useState } from "react";
import { X, ClipboardList } from "lucide-react";

const MONTH_NAMES = [
  "", "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const FIELD_LABELS: Record<string, string> = {
  new_joiners: "New Joiners",
  voluntary_exits: "Voluntary Exits",
  involuntary_exits: "Involuntary Exits",
  pa_pip_exits: "PA/PIP Exits",
  opening_hc: "Opening HC",
  exited_employees: "Total Exits",
};

interface AuditLogDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function AuditLogDrawer({ open, onClose }: AuditLogDrawerProps) {
  const [logs, setLogs] = useState<any[] | null>(null);

  useEffect(() => {
    if (!open) return;
    setLogs(null);
    fetch("/api/audit-log")
      .then((r) => r.json())
      .then((data) => setLogs(Array.isArray(data) ? data : []));
  }, [open]);

  return (
    <div
      className={`fixed inset-y-0 right-0 z-50 flex w-full max-w-lg flex-col bg-white shadow-2xl transition-transform duration-300 ${
        open ? "translate-x-0" : "translate-x-full"
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between bg-[#0f172a] px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-500 rounded-lg flex items-center justify-center">
            <ClipboardList className="h-4 w-4 text-white" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white">Override Audit Log</h2>
            <p className="text-xs text-slate-400">All manual field overrides</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="text-slate-400 hover:text-white transition-colors"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {!logs ? (
          <div className="flex items-center justify-center h-32">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
          </div>
        ) : logs.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 gap-3 text-gray-400">
            <ClipboardList className="h-10 w-10 text-gray-200" />
            <p className="text-sm font-medium text-gray-500">No overrides recorded yet</p>
            <p className="text-xs text-gray-400">Manual edits will appear here</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {logs.map((log: any) => (
              <div key={log.id} className="px-6 py-4 hover:bg-gray-50 transition-colors">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-bold text-gray-800">
                        {MONTH_NAMES[log.month]} {log.year}
                      </span>
                      <span className="text-xs bg-indigo-50 text-indigo-700 rounded-md px-2 py-0.5 font-medium">
                        {FIELD_LABELS[log.field_name] ?? log.field_name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-gray-400">Changed by</span>
                      <span className="font-medium text-gray-700">{log.overridden_by}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-sm flex-shrink-0">
                    <span className="text-red-500 line-through font-medium">{log.original_value}</span>
                    <span className="text-gray-300">→</span>
                    <span className="text-emerald-600 font-bold">{log.overridden_value}</span>
                  </div>
                </div>
                <p className="text-[10px] text-gray-400 mt-1.5">
                  {new Date(log.overridden_at).toLocaleString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
