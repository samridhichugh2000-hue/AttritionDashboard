import { NextRequest, NextResponse } from "next/server";
import { fetchKoenigData, hasRmsConfig } from "@/lib/rms";

// GET /api/rms/verify?fromYear=2025&fromMonth=1&toYear=2026&toMonth=3
export async function GET(req: NextRequest) {
  if (!hasRmsConfig()) {
    return new NextResponse("Missing env vars", { status: 500 });
  }

  const { searchParams } = new URL(req.url);
  const fromYear  = parseInt(searchParams.get("fromYear")  ?? "2025");
  const fromMonth = parseInt(searchParams.get("fromMonth") ?? "1");
  const toYear    = parseInt(searchParams.get("toYear")    ?? String(new Date().getFullYear()));
  const toMonth   = parseInt(searchParams.get("toMonth")   ?? String(new Date().getMonth() + 1));

  const MONTHS = ["","Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

  const rows: string[] = [];
  let year = fromYear;
  let month = fromMonth;

  while (year < toYear || (year === toYear && month <= toMonth)) {
    try {
      const d = await fetchKoenigData(year, month);
      const formulaClosing = d.Opening_Head_Count + d.Total_Joiners - d.Total_Exits;
      rows.push(`
        <tr>
          <td>${MONTHS[month]} ${year}</td>
          <td>${d.Opening_Head_Count}</td>
          <td>${d.Total_Joiners}</td>
          <td>${d.Total_Exits}</td>
          <td>${d.Total_Exits_Voluntary}</td>
          <td>${d.Total_Exits_InVoluntary}</td>
          <td>${d.pa_pip_exits}</td>
          <td>${d.Closing_Head_Count}</td>
          <td>${formulaClosing}</td>
          <td style="color:${d.Closing_Head_Count !== formulaClosing ? 'red' : 'green'};font-weight:bold">
            ${d.Closing_Head_Count - formulaClosing}
          </td>
        </tr>`);
    } catch (e: any) {
      rows.push(`<tr><td>${MONTHS[month]} ${year}</td><td colspan="9" style="color:red">${e.message}</td></tr>`);
    }
    month++;
    if (month > 12) { month = 1; year++; }
  }

  const html = `<!DOCTYPE html>
<html>
<head>
  <title>RMS Data Verification</title>
  <style>
    body { font-family: sans-serif; padding: 24px; }
    h2 { margin-bottom: 16px; }
    table { border-collapse: collapse; width: 100%; font-size: 13px; }
    th { background: #1e40af; color: white; padding: 10px 14px; text-align: right; }
    th:first-child { text-align: left; }
    td { padding: 8px 14px; text-align: right; border-bottom: 1px solid #e5e7eb; }
    td:first-child { text-align: left; font-weight: 600; }
    tr:hover { background: #f9fafb; }
    .note { margin-top: 12px; font-size: 12px; color: #6b7280; }
  </style>
</head>
<body>
  <h2>RMS API Data Verification</h2>
  <table>
    <thead>
      <tr>
        <th>Month</th>
        <th>Opening HC</th>
        <th>Joiners</th>
        <th>Exits</th>
        <th>Voluntary</th>
        <th>Involuntary</th>
        <th>PA/PIP</th>
        <th>API Closing</th>
        <th>Formula Closing</th>
        <th>Diff</th>
      </tr>
    </thead>
    <tbody>${rows.join("")}</tbody>
  </table>
  <p class="note">Formula Closing = Opening + Joiners − Exits &nbsp;|&nbsp; Diff = API Closing − Formula Closing &nbsp;|&nbsp; Red = mismatch</p>
</body>
</html>`;

  return new NextResponse(html, {
    headers: { "Content-Type": "text/html" },
  });
}
