import { NextRequest, NextResponse } from "next/server";
import { ConvexHttpClient } from "convex/browser";
import { api } from "@/convex/_generated/api";

export async function POST(req: NextRequest) {
  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
  if (!convexUrl) {
    return NextResponse.json({ error: "NEXT_PUBLIC_CONVEX_URL not configured" }, { status: 500 });
  }

  try {
    const { year, month, field_name, new_value, overridden_by } = await req.json();

    if (!year || !month || !field_name || new_value === undefined) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const convex = new ConvexHttpClient(convexUrl);
    await convex.mutation(api.headcount.overrideField, {
      year,
      month,
      field_name,
      new_value,
      overridden_by: overridden_by ?? "HR User",
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
