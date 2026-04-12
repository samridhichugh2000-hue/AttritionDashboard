import { NextResponse } from "next/server";
import { fetchAllEmployees } from "@/lib/rms";

export async function GET() {
  try {
    const records = await fetchAllEmployees();
    return NextResponse.json(records);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
