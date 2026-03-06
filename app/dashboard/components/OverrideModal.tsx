"use client";

import { useState } from "react";
import { X, Pencil } from "lucide-react";

interface OverrideModalProps {
  open: boolean;
  year: number;
  month: number;
  fieldName: string;
  currentValue: number;
  onClose: () => void;
  onSave: (newValue: number, overriddenBy: string) => Promise<void>;
}

const MONTH_NAMES = [
  "", "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const FIELD_LABELS: Record<string, string> = {
  new_joiners: "New Joiners",
  voluntary_exits: "Voluntary Exits",
  involuntary_exits: "Involuntary Exits",
  pa_pip_exits: "PA/PIP Exits",
  opening_hc: "Opening Headcount",
  exited_employees: "Total Exits",
};

export function OverrideModal({
  open,
  year,
  month,
  fieldName,
  currentValue,
  onClose,
  onSave,
}: OverrideModalProps) {
  const [value, setValue] = useState(String(currentValue));
  const [overriddenBy, setOverriddenBy] = useState("HR User");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSave = async () => {
    const parsed = parseFloat(value);
    if (isNaN(parsed) || parsed < 0) {
      setError("Please enter a valid non-negative number.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave(parsed, overriddenBy);
      onClose();
    } catch (e: any) {
      setError(e.message ?? "Save failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl mx-4 overflow-hidden">
        {/* Header */}
        <div className="bg-[#0f172a] px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-amber-500 rounded-lg flex items-center justify-center">
              <Pencil className="h-4 w-4 text-white" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">Override Value</h2>
              <p className="text-xs text-slate-400">
                {FIELD_LABELS[fieldName] ?? fieldName} &bull; {MONTH_NAMES[month]} {year}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6">
          <div className="mb-5 flex items-center justify-between rounded-xl bg-gray-50 border border-gray-200 px-4 py-3">
            <span className="text-xs text-gray-500">Current value</span>
            <span className="text-lg font-bold text-gray-800">{currentValue.toLocaleString("en-IN")}</span>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wide mb-1.5">
                New Value
              </label>
              <input
                type="number"
                min={0}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-shadow"
                autoFocus
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wide mb-1.5">
                Your Name / ID
              </label>
              <input
                type="text"
                value={overriddenBy}
                onChange={(e) => setOverriddenBy(e.target.value)}
                className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-shadow"
              />
            </div>
          </div>

          {error && (
            <p className="mt-3 text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <p className="mt-4 text-xs text-gray-400">
            This change will cascade to all subsequent months&apos; opening headcount.
          </p>
        </div>

        {/* Footer */}
        <div className="px-6 pb-6 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors"
          >
            {saving ? "Saving…" : "Save Override"}
          </button>
        </div>
      </div>
    </div>
  );
}
