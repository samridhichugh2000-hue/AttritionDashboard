import { NextRequest, NextResponse } from "next/server";
import { ConvexHttpClient } from "convex/browser";
import { api } from "@/convex/_generated/api";
import { fetchKoenigData, hasRmsConfig } from "@/lib/rms";

export async function POST(req: NextRequest) {
  if (!hasRmsConfig()) {
    return NextResponse.json({ error: "Missing env vars" }, { status: 500 });
  }

  try {
    const { year, month } = await req.json();
    if (!year || !month) {
      return NextResponse.json({ error: "year and month required" }, { status: 400 });
    }

    const row = await fetchKoenigData(year, month);

    const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);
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

    return NextResponse.json({ success: true, year, month, data: row });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
