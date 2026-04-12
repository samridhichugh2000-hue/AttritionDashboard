import { NextResponse } from "next/server";
import { listAuditLog } from "@/lib/headcount-db";

export async function GET() {
  try {
    const logs = await listAuditLog();
    return NextResponse.json(logs);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
