import { NextRequest, NextResponse } from "next/server";
import { hasRmsConfig } from "@/lib/rms";

const MONTHS = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export async function GET(req: NextRequest) {
  if (!hasRmsConfig()) {
    return NextResponse.json({ error: "Missing env vars" }, { status: 500 });
  }

  const { searchParams } = new URL(req.url);
  const year = parseInt(searchParams.get("year") ?? String(new Date().getFullYear()));
  const month = parseInt(searchParams.get("month") ?? String(new Date().getMonth() + 1));

  const baseUrl = process.env.RMS_BASE_URL!;
  const userName = process.env.RMS_USERNAME!;
  const p1 = process.env.RMS_PASSWORD_P1 ?? "";
  const p2 = process.env.RMS_PASSWORD_P2 ?? "";
  const userPassword = `${p1}$$${p2}`;
  const userRole = process.env.RMS_ROLE ?? "PMS";

  // Auth
  const tokenRes = await fetch(`${baseUrl}/api/Kites/Operator/GetToken`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userName, userPassword, userRole }),
  });
  const tokenData = await tokenRes.json();
  if (tokenData.statuscode !== 200) {
    return NextResponse.json({ step: "auth", error: tokenData.message }, { status: 400 });
  }
  const { accessToken, deviceToken } = tokenData.content;

  const lastDay = new Date(year, month, 0).getDate();
  const from = `01-${MONTHS[month]}-${year}`;
  const to = `${lastDay}-${MONTHS[month]}-${year}`;

  async function callApi(apikey: string) {
    const url = new URL(`${baseUrl}/api/Kites/Operator/common`);
    url.searchParams.set("apikey", apikey);
    url.searchParams.set("accessToken", accessToken);
    url.searchParams.set("deviceToken", deviceToken);

    const body =
      apikey === "2"
        ? { FromDate: from, ToDate: to, EmployeeName: "" }
        : { From: from, To: to };

    const res = await fetch(url.toString(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = await res.json();
    const rows = typeof json.content === "string" ? JSON.parse(json.content) : json.content;
    return { statuscode: json.statuscode, rowCount: rows?.length, firstRow: rows?.[0], allRows: rows };
  }

  const [hc, pip] = await Promise.all([callApi("1"), callApi("2")]);

  return NextResponse.json({
    requestDates: { From: from, To: to },
    headcount_apikey1: hc,
    papip_apikey2: {
      rowCount: pip.rowCount,
      firstRow: pip.firstRow,
      // Show first 3 rows to understand structure
      sampleRows: pip.allRows?.slice(0, 3),
    },
  });
}
