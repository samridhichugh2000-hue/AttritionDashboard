import { action } from "./_generated/server";
import { api } from "./_generated/api";
import { v } from "convex/values";

const MONTH_SHORT = ["", "jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

function formatApiDate(day: number, month: number, year: number): string {
  return `${String(day).padStart(2, "0")}-${MONTH_SHORT[month]}-${year}`;
}

function lastDayOfMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

// Step 1: Get access token + device token from Koenig API
async function getTokens(baseUrl: string, userName: string, userPassword: string, userRole: string) {
  const res = await fetch(`${baseUrl}/api/Kites/Operator/GetToken`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userName, userPassword, userRole }),
  });

  if (!res.ok) {
    throw new Error(`GetToken failed: ${res.status} ${res.statusText}`);
  }

  const data = await res.json();
  if (data.statuscode !== 200) {
    throw new Error(`GetToken error: ${data.message}`);
  }

  return {
    accessToken: data.content.accessToken as string,
    deviceToken: data.content.deviceToken as string,
  };
}

// Step 2: Fetch employee count for a date range
async function fetchEmployeeCount(
  baseUrl: string,
  accessToken: string,
  deviceToken: string,
  from: string,
  to: string
) {
  const res = await fetch(`${baseUrl}/api/Kites/Operator/common`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      token: { accessToken, deviceToken },
      From: from,
      To: to,
    }),
  });

  if (!res.ok) {
    throw new Error(`Employee count API failed: ${res.status} ${res.statusText}`);
  }

  const data = await res.json();
  if (data.statuscode !== 200) {
    throw new Error(`Employee count error: ${data.message}`);
  }

  // content is a JSON string — parse it
  const rows: Array<{
    Opening_Head_Count: number;
    Closing_Head_Count: number;
    Total_Joiners: number;
    Total_Exits: number;
    Total_Exits_Voluntary: number;
    Total_Exits_InVoluntary: number;
  }> = typeof data.content === "string" ? JSON.parse(data.content) : data.content;

  if (!rows || rows.length === 0) {
    throw new Error("No data returned from employee count API");
  }

  return rows[0];
}

// Action: sync a specific month from Koenig RMS API
export const syncMonth = action({
  args: {
    year: v.number(),
    month: v.number(),
    baseUrl: v.string(),
    userName: v.string(),
    userPassword: v.string(),
    userRole: v.string(),
  },
  handler: async (ctx, { year, month, baseUrl, userName, userPassword, userRole }) => {
    const from = formatApiDate(1, month, year);
    const to = formatApiDate(lastDayOfMonth(year, month), month, year);

    // Step 1: Authenticate
    const { accessToken, deviceToken } = await getTokens(baseUrl, userName, userPassword, userRole);

    // Step 2: Fetch data
    const row = await fetchEmployeeCount(baseUrl, accessToken, deviceToken, from, to);

    // Upsert into Convex — API provides opening & closing HC directly
    await ctx.runMutation(api.headcount.upsertFromRMS, {
      year,
      month,
      opening_hc: row.Opening_Head_Count,
      new_joiners: row.Total_Joiners,
      exited_employees: row.Total_Exits,
      voluntary_exits: row.Total_Exits_Voluntary,
      involuntary_exits: row.Total_Exits_InVoluntary,
      pa_pip_exits: 0, // not provided by this API
    });

    return { success: true, year, month, data: row };
  },
});
