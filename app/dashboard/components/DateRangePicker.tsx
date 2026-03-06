"use client";

import { CalendarRange } from "lucide-react";

interface DateRangePickerProps {
  showAllTime: boolean;
  onToggleAllTime: (v: boolean) => void;
  startMonth: string;
  endMonth: string;
  onStartChange: (v: string) => void;
  onEndChange: (v: string) => void;
}

export function DateRangePicker({
  showAllTime,
  onToggleAllTime,
  startMonth,
  endMonth,
  onStartChange,
  onEndChange,
}: DateRangePickerProps) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex items-center gap-2 text-xs font-semibold text-gray-500 uppercase tracking-wide">
        <CalendarRange className="h-3.5 w-3.5" />
        <span>Period</span>
      </div>

      {/* Toggle */}
      <div className="flex rounded-lg border border-gray-200 overflow-hidden text-xs">
        <button
          onClick={() => onToggleAllTime(false)}
          className={`px-3 py-1.5 font-medium transition-colors ${
            !showAllTime ? "bg-indigo-600 text-white" : "bg-white text-gray-600 hover:bg-gray-50"
          }`}
        >
          Last 12 months
        </button>
        <button
          onClick={() => onToggleAllTime(true)}
          className={`px-3 py-1.5 font-medium transition-colors ${
            showAllTime ? "bg-indigo-600 text-white" : "bg-white text-gray-600 hover:bg-gray-50"
          }`}
        >
          All time
        </button>
      </div>

      {/* Date inputs */}
      {!showAllTime && (
        <div className="flex items-center gap-2">
          <input
            type="month"
            value={startMonth}
            onChange={(e) => onStartChange(e.target.value)}
            className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
          />
          <span className="text-gray-400 text-xs">→</span>
          <input
            type="month"
            value={endMonth}
            onChange={(e) => onEndChange(e.target.value)}
            className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
          />
        </div>
      )}
    </div>
  );
}
