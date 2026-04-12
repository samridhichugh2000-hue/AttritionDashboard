"use client";

import { useState, useRef, KeyboardEvent } from "react";
import { X, Send } from "lucide-react";
import { format, subMonths } from "date-fns";

interface SendReportModalProps {
  open: boolean;
  onClose: () => void;
}

export function SendReportModal({ open, onClose }: SendReportModalProps) {
  const [selectedMonth, setSelectedMonth] = useState(
    format(subMonths(new Date(), 1), "yyyy-MM")
  );
  const [tags, setTags] = useState<string[]>([]);
  const [inputVal, setInputVal] = useState("");
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ type: "success" | "error"; msg: string } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const [year, month] = selectedMonth.split("-").map(Number);
  const monthLabel = new Date(year, month - 1).toLocaleDateString("en-IN", { month: "long", year: "numeric" });

  function commitInput() {
    const val = inputVal.trim().replace(/,$/, "");
    if (val && !tags.includes(val)) {
      setTags((prev) => [...prev, val]);
    }
    setInputVal("");
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      commitInput();
    } else if (e.key === "Backspace" && inputVal === "" && tags.length > 0) {
      setTags((prev) => prev.slice(0, -1));
    }
  }

  function removeTag(email: string) {
    setTags((prev) => prev.filter((t) => t !== email));
  }

  async function handleSend() {
    commitInput();
    const to = [...tags, ...(inputVal.trim() ? [inputVal.trim()] : [])].filter(Boolean);
    if (!to.length) {
      setResult({ type: "error", msg: "Add at least one recipient." });
      return;
    }

    setSending(true);
    setResult(null);
    try {
      const res = await fetch("/api/report/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ year, month, to }),
      });
      const data = await res.json();
      if (!res.ok) {
        setResult({ type: "error", msg: data.error ?? "Failed to send report." });
      } else {
        setResult({ type: "success", msg: `Report for ${monthLabel} sent to ${to.length} recipient${to.length > 1 ? "s" : ""}.` });
        setTags([]);
        setInputVal("");
      }
    } catch (e: any) {
      setResult({ type: "error", msg: e.message });
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl mx-4">

        {/* Header */}
        <div className="flex items-center justify-between bg-[#0f172a] px-6 py-4 rounded-t-2xl">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-indigo-500 rounded-lg flex items-center justify-center">
              <Send className="h-4 w-4 text-white" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">Send Attrition Report</h2>
              <p className="text-xs text-slate-400 mt-0.5">Sends via email with full department exit breakdown</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Month picker */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wide mb-2">
              Report Month
            </label>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              max={format(new Date(), "yyyy-MM")}
              className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* What's included */}
          <div className="rounded-xl bg-indigo-50 border border-indigo-100 px-4 py-3 space-y-1">
            <p className="text-xs font-semibold text-indigo-700 mb-2">Report includes:</p>
            {[
              "Attrition trend chart + monthly data table",
              "Opening / Closing HC, Joiners, Exits breakdown",
              "Employee exits — Sales, Training, Other",
            ].map((item) => (
              <div key={item} className="flex items-center gap-2 text-xs text-indigo-600">
                <span className="w-1 h-1 rounded-full bg-indigo-400 flex-shrink-0" />
                {item}
              </div>
            ))}
          </div>

          {/* Recipients tag input */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wide mb-2">
              Recipients
            </label>
            <div
              className="min-h-[44px] w-full flex flex-wrap gap-1.5 items-center rounded-xl border border-gray-200 px-3 py-2 focus-within:ring-2 focus-within:ring-indigo-500 focus-within:border-indigo-500 cursor-text"
              onClick={() => inputRef.current?.focus()}
            >
              {tags.map((email) => (
                <span
                  key={email}
                  className="inline-flex items-center gap-1 bg-indigo-100 text-indigo-700 text-xs font-medium px-2 py-1 rounded-lg"
                >
                  {email}
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); removeTag(email); }}
                    className="text-indigo-400 hover:text-indigo-700 transition-colors"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
              <input
                ref={inputRef}
                type="email"
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                onKeyDown={handleKeyDown}
                onBlur={commitInput}
                placeholder={tags.length === 0 ? "email@koenig-solutions.com" : "Add another…"}
                className="flex-1 min-w-[160px] text-sm outline-none bg-transparent placeholder-gray-400"
              />
            </div>
            <p className="mt-1.5 text-[11px] text-gray-400">Press Enter or comma to add each recipient</p>
          </div>

          {/* Result message */}
          {result && (
            <div className={`rounded-xl px-4 py-3 text-xs font-medium ${
              result.type === "success"
                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                : "bg-red-50 text-red-700 border border-red-200"
            }`}>
              {result.msg}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-2 px-6 pb-6">
          <button
            onClick={onClose}
            className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSend}
            disabled={sending}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors"
          >
            <Send className={`h-3.5 w-3.5 ${sending ? "animate-pulse" : ""}`} />
            {sending ? "Sending…" : "Send Report"}
          </button>
        </div>

      </div>
    </div>
  );
}
