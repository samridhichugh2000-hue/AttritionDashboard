import { NextRequest, NextResponse } from "next/server";
import { fetchEmployeeExits } from "@/lib/rms";

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const now = new Date();
  const year = parseInt(searchParams.get("year") ?? String(now.getFullYear()), 10);
  const month = parseInt(searchParams.get("month") ?? String(now.getMonth() + 1), 10);

  try {
    const records = await fetchEmployeeExits(year, month);
    return NextResponse.json(records);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
