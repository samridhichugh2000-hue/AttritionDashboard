import { NextRequest, NextResponse } from "next/server";
import { sendMail } from "@/lib/graph";
import { getByYearMonth, listAll } from "@/lib/headcount-db";
import { fetchEmployeeExits, getDeptGroup } from "@/lib/rms";

const MONTH_NAMES = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function fmtDate(dateStr: string): string {
  if (!dateStr) return "—";
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  } catch { return dateStr; }
}

function buildTrendChartUrl(trend: any[]): string {
  const labels = trend.map((r) => `${MONTH_NAMES[r.month]} '${String(r.year).slice(2)}`);
  const config = {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: "Attrition %",
          data: trend.map((r) => +r.attrition_pct.toFixed(1)),
          borderColor: "#6366f1",
          backgroundColor: "rgba(99,102,241,0.08)",
          borderWidth: 2.5,
          pointRadius: 3,
          pointBackgroundColor: "#6366f1",
          fill: false,
        },
        {
          label: "Voluntary %",
          data: trend.map((r) => +r.voluntary_attrition_pct.toFixed(1)),
          borderColor: "#f59e0b",
          backgroundColor: "rgba(245,158,11,0.08)",
          borderWidth: 2,
          pointRadius: 3,
          pointBackgroundColor: "#f59e0b",
          borderDash: [5, 3],
          fill: false,
        },
      ],
    },
    options: {
      scales: {
        yAxes: [{ ticks: { callback: (v: number) => `${v}%`, fontSize: 11 }, gridLines: { color: "#f1f5f9" } }],
        xAxes: [{ ticks: { fontSize: 10 } }],
      },
      legend: { position: "top", labels: { fontSize: 11, boxWidth: 12 } },
    },
  };
  return `https://quickchart.io/chart?c=${encodeURIComponent(JSON.stringify(config))}&width=620&height=220&backgroundColor=white`;
}

function buildHtml(record: any, exits: any[], trend: any[], monthLabel: string): string {
  const salesExits    = exits.filter((e) => getDeptGroup(e.department) === "Sales" || e.department === "Sales");
  const trainingExits = exits.filter((e) => e.department === "Training Delivery Inhouse");
  const otherExits    = exits.filter((e) => {
    const g = getDeptGroup(e.department);
    return g === "Other";
  });

  const deptSections = [
    { label: "Sales", color: "#059669", bg: "#ecfdf5", rows: salesExits },
    { label: "Training Delivery Inhouse", color: "#d97706", bg: "#fffbeb", rows: trainingExits },
    { label: "Other", color: "#6b7280", bg: "#f9fafb", rows: otherExits },
  ];

  const exitRows = deptSections
    .filter((s) => s.rows.length > 0)
    .map((s) => `
      <tr>
        <td colspan="7" style="padding:10px 14px 6px;background:${s.bg};font-size:11px;font-weight:700;color:${s.color};text-transform:uppercase;letter-spacing:0.05em;border-top:2px solid ${s.color}20;">
          ${s.label} &nbsp;(${s.rows.length})
        </td>
      </tr>
      ${s.rows.map((e, i) => `
        <tr style="background:${i % 2 === 0 ? "#fff" : "#f8fafc"};">
          <td style="padding:8px 14px;font-size:11px;color:#64748b;font-family:monospace;">${e.empCode}</td>
          <td style="padding:8px 14px;font-size:12px;font-weight:600;color:#1e293b;">${e.name}</td>
          <td style="padding:8px 14px;font-size:11px;color:#475569;">${e.designation || "—"}</td>
          <td style="padding:8px 14px;font-size:11px;color:#64748b;">${fmtDate(e.doj)}</td>
          <td style="padding:8px 14px;font-size:11px;color:#64748b;">${fmtDate(e.lwd)}</td>
          <td style="padding:8px 14px;font-size:11px;">
            <span style="display:inline-block;padding:2px 8px;border-radius:9999px;font-size:10px;font-weight:600;background:${e.exitType === "Voluntary" ? "#ffe4e6" : "#ffedd5"};color:${e.exitType === "Voluntary" ? "#be123c" : "#c2410c"};">
              ${e.exitType || "—"}
            </span>
          </td>
          <td style="padding:8px 14px;font-size:11px;color:#64748b;">${e.paPipStatus || "—"}</td>
        </tr>
      `).join("")}
    `).join("");

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f0f2f5;font-family:Arial,Helvetica,sans-serif;">
<div style="max-width:700px;margin:24px auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,0.08);">

  <!-- Header -->
  <div style="background:#0f172a;padding:28px 32px;">
    <h1 style="margin:0;color:#fff;font-size:18px;font-weight:700;line-height:1.2;">Attrition Analytics Report</h1>
    <p style="margin:4px 0 0;color:#94a3b8;font-size:12px;">Koenig Solutions &nbsp;·&nbsp; ${monthLabel} &nbsp;·&nbsp; Internal HR Report</p>
  </div>

  <!-- KPI Summary -->
  <div style="padding:24px 32px;border-bottom:1px solid #f1f5f9;">
    <h2 style="margin:0 0 14px;font-size:11px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:0.08em;">Monthly Summary</h2>
    <table width="100%" cellpadding="0" cellspacing="8">
      <tr>
        <td style="width:23%;padding:14px;background:#fef2f2;border-radius:10px;text-align:center;">
          <div style="font-size:26px;font-weight:700;color:#e11d48;">${record.attrition_pct.toFixed(1)}%</div>
          <div style="font-size:11px;color:#9ca3af;margin-top:4px;">Total Attrition</div>
        </td>
        <td style="width:3%;"></td>
        <td style="width:23%;padding:14px;background:#fffbeb;border-radius:10px;text-align:center;">
          <div style="font-size:26px;font-weight:700;color:#d97706;">${record.voluntary_attrition_pct.toFixed(1)}%</div>
          <div style="font-size:11px;color:#9ca3af;margin-top:4px;">Voluntary</div>
        </td>
        <td style="width:3%;"></td>
        <td style="width:23%;padding:14px;background:#eff6ff;border-radius:10px;text-align:center;">
          <div style="font-size:26px;font-weight:700;color:#2563eb;">${record.closing_hc}</div>
          <div style="font-size:11px;color:#9ca3af;margin-top:4px;">Closing HC</div>
        </td>
        <td style="width:3%;"></td>
        <td style="width:23%;padding:14px;background:#f0fdf4;border-radius:10px;text-align:center;">
          <div style="font-size:26px;font-weight:700;color:#16a34a;">${record.new_joiners}</div>
          <div style="font-size:11px;color:#9ca3af;margin-top:4px;">New Joiners</div>
        </td>
      </tr>
    </table>
  </div>

  <!-- Headcount Details -->
  <div style="padding:24px 32px;border-bottom:1px solid #f1f5f9;">
    <h2 style="margin:0 0 14px;font-size:11px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:0.08em;">Headcount Details</h2>
    <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;border-radius:8px;overflow:hidden;border:1px solid #e2e8f0;">
      <tr style="background:#f8fafc;">
        <td style="padding:10px 16px;font-size:12px;color:#64748b;border-bottom:1px solid #e2e8f0;width:25%;">Opening HC</td>
        <td style="padding:10px 16px;font-size:13px;font-weight:700;color:#1e293b;border-bottom:1px solid #e2e8f0;width:25%;">${record.opening_hc}</td>
        <td style="padding:10px 16px;font-size:12px;color:#64748b;border-bottom:1px solid #e2e8f0;border-left:1px solid #e2e8f0;width:25%;">Total Exits</td>
        <td style="padding:10px 16px;font-size:13px;font-weight:700;color:#1e293b;border-bottom:1px solid #e2e8f0;width:25%;">${record.exited_employees}</td>
      </tr>
      <tr>
        <td style="padding:10px 16px;font-size:12px;color:#64748b;border-bottom:1px solid #e2e8f0;">New Joiners</td>
        <td style="padding:10px 16px;font-size:13px;font-weight:700;color:#16a34a;border-bottom:1px solid #e2e8f0;">${record.new_joiners}</td>
        <td style="padding:10px 16px;font-size:12px;color:#64748b;border-bottom:1px solid #e2e8f0;border-left:1px solid #e2e8f0;">Voluntary Exits</td>
        <td style="padding:10px 16px;font-size:13px;font-weight:700;color:#1e293b;border-bottom:1px solid #e2e8f0;">${record.voluntary_exits}</td>
      </tr>
      <tr style="background:#f8fafc;">
        <td style="padding:10px 16px;font-size:12px;color:#64748b;border-bottom:1px solid #e2e8f0;">Closing HC</td>
        <td style="padding:10px 16px;font-size:13px;font-weight:700;color:#1e293b;border-bottom:1px solid #e2e8f0;">${record.closing_hc}</td>
        <td style="padding:10px 16px;font-size:12px;color:#64748b;border-bottom:1px solid #e2e8f0;border-left:1px solid #e2e8f0;">Involuntary Exits</td>
        <td style="padding:10px 16px;font-size:13px;font-weight:700;color:#1e293b;border-bottom:1px solid #e2e8f0;">${record.involuntary_exits}</td>
      </tr>
      <tr>
        <td style="padding:10px 16px;font-size:12px;color:#64748b;">Avg HC</td>
        <td style="padding:10px 16px;font-size:13px;font-weight:700;color:#1e293b;">${record.avg_hc.toFixed(1)}</td>
        <td style="padding:10px 16px;font-size:12px;color:#64748b;border-left:1px solid #e2e8f0;">PA / PIP Exits</td>
        <td style="padding:10px 16px;font-size:13px;font-weight:700;color:#1e293b;">${record.pa_pip_exits}</td>
      </tr>
    </table>
  </div>

  <!-- Attrition Trend -->
  <div style="padding:24px 32px;border-bottom:1px solid #f1f5f9;">
    <h2 style="margin:0 0 14px;font-size:11px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:0.08em;">Attrition Trend</h2>
    <img src="${buildTrendChartUrl(trend)}" width="620" height="220" alt="Attrition Trend Chart" style="display:block;border-radius:8px;margin-bottom:16px;"/>
    <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;font-size:12px;">
      <thead>
        <tr style="background:#0f172a;color:#fff;">
          <th style="padding:10px 14px;text-align:left;font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:0.06em;">Month</th>
          <th style="padding:10px 14px;text-align:right;font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:0.06em;">Opening HC</th>
          <th style="padding:10px 14px;text-align:right;font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:0.06em;">Joiners</th>
          <th style="padding:10px 14px;text-align:right;font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:0.06em;">Exits</th>
          <th style="padding:10px 14px;text-align:right;font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:0.06em;">Closing HC</th>
          <th style="padding:10px 14px;text-align:right;font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:0.06em;color:#a5b4fc;">Attrition %</th>
          <th style="padding:10px 14px;text-align:right;font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:0.06em;color:#fcd34d;">Vol. %</th>
        </tr>
      </thead>
      <tbody>
        ${trend.map((r, i) => {
          const isSelected = r.year === record.year && r.month === record.month;
          const bg = isSelected ? "#eef2ff" : i % 2 === 0 ? "#fff" : "#f8fafc";
          const fontWeight = isSelected ? "700" : "400";
          return `<tr style="background:${bg};">
            <td style="padding:9px 14px;font-size:12px;font-weight:${fontWeight};color:${isSelected ? "#4338ca" : "#1e293b"};border-bottom:1px solid #f1f5f9;">
              ${isSelected ? "▶ " : ""}${MONTH_NAMES[r.month]} ${r.year}
            </td>
            <td style="padding:9px 14px;text-align:right;font-size:12px;color:#475569;border-bottom:1px solid #f1f5f9;">${r.opening_hc}</td>
            <td style="padding:9px 14px;text-align:right;font-size:12px;color:#16a34a;border-bottom:1px solid #f1f5f9;">+${r.new_joiners}</td>
            <td style="padding:9px 14px;text-align:right;font-size:12px;color:#dc2626;border-bottom:1px solid #f1f5f9;">-${r.exited_employees}</td>
            <td style="padding:9px 14px;text-align:right;font-size:12px;font-weight:600;color:#1e293b;border-bottom:1px solid #f1f5f9;">${r.closing_hc}</td>
            <td style="padding:9px 14px;text-align:right;border-bottom:1px solid #f1f5f9;">
              <span style="display:inline-block;padding:2px 8px;border-radius:9999px;font-size:11px;font-weight:700;background:#eef2ff;color:#4338ca;">${r.attrition_pct.toFixed(1)}%</span>
            </td>
            <td style="padding:9px 14px;text-align:right;border-bottom:1px solid #f1f5f9;">
              <span style="display:inline-block;padding:2px 8px;border-radius:9999px;font-size:11px;font-weight:700;background:#fffbeb;color:#b45309;">${r.voluntary_attrition_pct.toFixed(1)}%</span>
            </td>
          </tr>`;
        }).join("")}
      </tbody>
    </table>
  </div>

  <!-- Employee Exits Department View -->
  <div style="padding:24px 32px;">
    <h2 style="margin:0 0 14px;font-size:11px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:0.08em;">
      Employee Exits — Department View &nbsp;<span style="font-weight:400;color:#cbd5e1;">(${exits.length} total)</span>
    </h2>
    ${exits.length === 0
      ? `<p style="color:#9ca3af;font-size:13px;margin:0;">No exit records for this month.</p>`
      : `<table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;font-size:12px;">
          <thead>
            <tr style="background:#0f172a;color:#fff;">
              <th style="padding:10px 14px;text-align:left;font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:0.06em;">Emp Code</th>
              <th style="padding:10px 14px;text-align:left;font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:0.06em;">Name</th>
              <th style="padding:10px 14px;text-align:left;font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:0.06em;">Designation</th>
              <th style="padding:10px 14px;text-align:left;font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:0.06em;">DOJ</th>
              <th style="padding:10px 14px;text-align:left;font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:0.06em;">LWD</th>
              <th style="padding:10px 14px;text-align:left;font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:0.06em;">Exit Type</th>
              <th style="padding:10px 14px;text-align:left;font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:0.06em;">PA/PIP</th>
            </tr>
          </thead>
          <tbody>${exitRows}</tbody>
        </table>`
    }
  </div>

  <!-- Footer -->
  <div style="padding:16px 32px;background:#f8fafc;border-top:1px solid #e2e8f0;">
    <p style="margin:0;font-size:11px;color:#94a3b8;text-align:center;">
      Koenig Solutions &nbsp;·&nbsp; Attrition Analytics Dashboard &nbsp;·&nbsp; Internal Use Only<br>
      Generated on ${new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" })}
    </p>
  </div>

</div>
</body>
</html>`;
}

export async function POST(req: NextRequest) {
  try {
    const { year, month, to } = await req.json();

    if (!year || !month || !to?.length) {
      return NextResponse.json({ error: "year, month and to (recipients) are required" }, { status: 400 });
    }

    const senderEmail = process.env.REPORT_SENDER_EMAIL;
    if (!senderEmail) {
      return NextResponse.json({ error: "REPORT_SENDER_EMAIL not configured" }, { status: 500 });
    }

    const [record, exits, trend] = await Promise.all([
      getByYearMonth(year, month),
      fetchEmployeeExits(year, month),
      listAll(),
    ]);

    if (!record) {
      return NextResponse.json({ error: `No headcount data for ${MONTH_NAMES[month]} ${year}` }, { status: 404 });
    }

    const monthLabel = `${MONTH_NAMES[month]} ${year}`;
    const html = buildHtml(record, exits, trend, monthLabel);

    await sendMail({
      from: senderEmail,
      to,
      subject: `Attrition Report — ${monthLabel}`,
      html,
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
