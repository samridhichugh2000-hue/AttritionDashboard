import { NextRequest, NextResponse } from "next/server";
import { overrideField } from "@/lib/headcount-db";

export async function POST(req: NextRequest) {
  try {
    const { year, month, field_name, new_value, overridden_by } = await req.json();

    if (!year || !month || !field_name || new_value === undefined) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    await overrideField({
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
