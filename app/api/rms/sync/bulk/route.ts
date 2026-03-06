import { NextRequest, NextResponse } from "next/server";
import { ConvexHttpClient } from "convex/browser";
import { api } from "@/convex/_generated/api";
import { fetchKoenigData, hasRmsConfig } from "@/lib/rms";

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

    const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);
    const synced: string[] = [];
    const errors: { month: string; error: string }[] = [];

    let year = fromYear;
    let month = fromMonth;

    while (year < toYear || (year === toYear && month <= toMonth)) {
      const label = `${year}-${String(month).padStart(2, "0")}`;
      try {
        const row = await fetchKoenigData(year, month);
        await convex.mutation(api.headcount.upsertFromRMS, {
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
