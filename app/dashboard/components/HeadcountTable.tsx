"use client";

import React, { useState } from "react";
import { Pencil, AlertTriangle } from "lucide-react";
import { OverrideModal } from "./OverrideModal";
import { MonthDetailPanel } from "./MonthDetailPanel";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";

interface MonthRecord {
  _id: string;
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
  is_overridden: boolean;
  rms_synced_at?: number;
}

interface HeadcountTableProps {
  data: MonthRecord[];
  allRecords?: MonthRecord[];
}

const MONTH_NAMES = [
  "", "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const EDITABLE_FIELDS: { key: keyof MonthRecord; label: string }[] = [
  { key: "opening_hc", label: "Opening HC" },
  { key: "new_joiners", label: "Joiners" },
  { key: "exited_employees", label: "Total Exits" },
  { key: "voluntary_exits", label: "Voluntary" },
  { key: "involuntary_exits", label: "Involuntary" },
  { key: "pa_pip_exits", label: "PA/PIP" },
];

type EditTarget = {
  year: number;
  month: number;
  fieldName: keyof MonthRecord;
  currentValue: number;
};

export function HeadcountTable({ data, allRecords }: HeadcountTableProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editTarget, setEditTarget] = useState<EditTarget | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);
  const overrideField = useMutation(api.headcount.overrideField);

  const showToast = (msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleSave = async (newValue: number, overriddenBy: string) => {
    if (!editTarget) return;
    await overrideField({
      year: editTarget.year,
      month: editTarget.month,
      field_name: editTarget.fieldName as any,
      new_value: newValue,
      overridden_by: overriddenBy,
    });
    showToast("Override saved and cascade applied.");
  };

  const fmt = (n: number) => n.toLocaleString("en-IN");
  const fmtPct = (n: number) => `${n.toFixed(1)}%`;

  return (
    <>
      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-xl px-4 py-3 text-sm text-white shadow-xl transition-all ${
            toast.type === "success" ? "bg-emerald-600" : "bg-red-600"
          }`}
        >
          {toast.msg}
        </div>
      )}

      {editTarget && (
        <OverrideModal
          open={!!editTarget}
          year={editTarget.year}
          month={editTarget.month}
          fieldName={String(editTarget.fieldName)}
          currentValue={editTarget.currentValue}
          onClose={() => setEditTarget(null)}
          onSave={handleSave}
        />
      )}

      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="bg-[#0f172a] text-white">
              <th className="sticky left-0 bg-[#0f172a] px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider">
                Month <span className="font-normal text-slate-400 normal-case tracking-normal">(click row)</span>
              </th>
              <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider">Opening HC</th>
              <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider">Joiners</th>
              <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider">Total Exits</th>
              <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider">Voluntary</th>
              <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider">Involuntary</th>
              <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider">PA/PIP</th>
              <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider bg-indigo-900">Closing HC</th>
              <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider">Avg HC</th>
              <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-indigo-300">Attrition %</th>
              <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-amber-300">Vol. %</th>
              <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider w-10"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {data.length === 0 ? (
              <tr>
                <td colSpan={12} className="px-4 py-16 text-center">
                  <div className="flex flex-col items-center gap-2 text-gray-400">
                    <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center">
                      <span className="text-xl">📊</span>
                    </div>
                    <p className="text-sm font-medium text-gray-500">No data available</p>
                    <p className="text-xs">Use &ldquo;Refresh&rdquo; to sync from RMS</p>
                  </div>
                </td>
              </tr>
            ) : (
              data.map((row, idx) => {
                const isOverridden = row.is_overridden;
                const isSelected = selectedId === row._id;
                const rowBg = isSelected
                  ? "bg-indigo-50 ring-1 ring-inset ring-indigo-200"
                  : isOverridden
                  ? "bg-amber-50 hover:bg-amber-100/70"
                  : idx % 2 === 0
                  ? "bg-white hover:bg-gray-50"
                  : "bg-gray-50/50 hover:bg-gray-100/70";

                return (
                  <React.Fragment key={row._id}>
                  <tr className={`transition-colors ${rowBg}`}>
                    <td
                      className={`sticky left-0 px-4 py-3 font-semibold text-sm cursor-pointer ${
                        isSelected
                          ? "bg-indigo-50 text-indigo-700"
                          : isOverridden
                          ? "bg-amber-50 text-gray-800"
                          : idx % 2 === 0
                          ? "bg-white text-gray-800"
                          : "bg-gray-50/50 text-gray-800"
                      }`}
                      onClick={() => setSelectedId((prev) => (prev === row._id ? null : row._id))}
                      title="Click to view month detail"
                    >
                      <span className={`flex items-center gap-1.5 ${isSelected ? "text-indigo-700" : ""}`}>
                        {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 flex-shrink-0" />}
                        {MONTH_NAMES[row.month]} {row.year}
                      </span>
                    </td>

                    {/* Editable cells */}
                    {EDITABLE_FIELDS.map(({ key }) => (
                      <td
                        key={key}
                        className="px-4 py-3 text-right cursor-pointer group relative"
                        onClick={() =>
                          setEditTarget({
                            year: row.year,
                            month: row.month,
                            fieldName: key,
                            currentValue: row[key] as number,
                          })
                        }
                      >
                        <span className={`${isOverridden ? "text-amber-700 font-semibold" : "text-gray-700"}`}>
                          {fmt(row[key] as number)}
                        </span>
                        <Pencil className="absolute right-2 top-1/2 -translate-y-1/2 h-3 w-3 text-indigo-300 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </td>
                    ))}

                    {/* Computed cells */}
                    <td className="px-4 py-3 text-right font-bold text-gray-800 bg-indigo-50/30">{fmt(row.closing_hc)}</td>
                    <td className="px-4 py-3 text-right text-gray-500 text-xs">{row.avg_hc.toFixed(1)}</td>
                    <td className="px-4 py-3 text-right">
                      <span className="inline-flex items-center justify-end min-w-[52px] rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-bold text-indigo-700">
                        {fmtPct(row.attrition_pct)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="inline-flex items-center justify-end min-w-[52px] rounded-md bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-700">
                        {fmtPct(row.voluntary_attrition_pct)}
                      </span>
                    </td>

                    {/* Override indicator */}
                    <td className="px-4 py-3 text-center">
                      {isOverridden && (
                        <AlertTriangle className="h-4 w-4 text-amber-500 inline-block" aria-label="Manual override" />
                      )}
                    </td>
                  </tr>

                  {/* Inline detail panel row */}
                  {isSelected && (
                    <tr>
                      <td colSpan={12} className="p-0 border-b-2 border-indigo-200">
                        <MonthDetailPanel
                          record={row}
                          previousRecord={(() => {
                            const source = allRecords ?? data;
                            const i = source.findIndex((r) => r._id === row._id);
                            return i > 0 ? source[i - 1] : null;
                          })()}
                          onClose={() => setSelectedId(null)}
                        />
                      </td>
                    </tr>
                  )}
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
