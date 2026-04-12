import { NextResponse } from "next/server";
import { listAll } from "@/lib/headcount-db";

export async function GET() {
  try {
    const records = await listAll();
    return NextResponse.json(records);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
