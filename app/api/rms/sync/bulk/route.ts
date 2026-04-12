import { NextRequest, NextResponse } from "next/server";
import { fetchKoenigData, hasRmsConfig } from "@/lib/rms";
import { upsertFromRMS } from "@/lib/headcount-db";

export async function POST(req: NextRequest) {
  if (!hasRmsConfig()) {
    return NextResponse.json({ error: "Missing env vars" }, { status: 500 });
  }

  try {
    const { fromYear, fromMonth, toYear, toMonth } = await req.json();
    if (!fromYear || !fromMonth || !toYear || !toMonth) {
      return NextResponse.json(
        { error: "fromYear, fromMonth, toYear, toMonth required" },
        { status: 400 }
      );
    }

    const synced: string[] = [];
    const errors: { month: string; error: string }[] = [];

    // Enforce minimum start date of Jan 2026
    let year = fromYear < 2026 ? 2026 : fromYear;
    let month = fromYear < 2026 ? 1 : (fromYear === 2026 && fromMonth < 1 ? 1 : fromMonth);

    while (year < toYear || (year === toYear && month <= toMonth)) {
      const label = `${year}-${String(month).padStart(2, "0")}`;
      try {
        const row = await fetchKoenigData(year, month);
        await upsertFromRMS({
          year,
          month,
          opening_hc: row.Opening_Head_Count,
          new_joiners: row.Total_Joiners,
          exited_employees: row.Total_Exits,
          voluntary_exits: row.Total_Exits_Voluntary,
          involuntary_exits: row.Total_Exits_InVoluntary,
          pa_pip_exits: row.pa_pip_exits,
        });
        synced.push(label);
      } catch (e: any) {
        errors.push({ month: label, error: e.message });
      }

      month++;
      if (month > 12) { month = 1; year++; }
    }

    return NextResponse.json({ synced, errors });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
