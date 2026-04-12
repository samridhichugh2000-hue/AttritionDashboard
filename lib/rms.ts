const MONTHS = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function getRmsPassword(): string {
  const p1 = process.env.RMS_PASSWORD_P1 ?? "";
  const p2 = process.env.RMS_PASSWORD_P2 ?? "";
  if (p1 || p2) return `${p1}$$${p2}`;
  return process.env.RMS_PASSWORD ?? "";
}

export type KoenigMonthData = {
  Opening_Head_Count: number;
  Closing_Head_Count: number;
  Total_Joiners: number;
  Total_Exits: number;
  Total_Exits_Voluntary: number;
  Total_Exits_InVoluntary: number;
  pa_pip_exits: number;
};

async function callCommonEndpoint(
  baseUrl: string,
  accessToken: string,
  deviceToken: string,
  apikey: string,
  from: string,
  to: string
): Promise<any[]> {
  const url = new URL(`${baseUrl}/api/Kites/Operator/common`);
  url.searchParams.set("apikey", apikey);
  url.searchParams.set("accessToken", accessToken);
  url.searchParams.set("deviceToken", deviceToken);

  // apikey=1 (headcount) uses From/To
  // apikey=2 (PA/PIP)    uses FromDate/ToDate + EmployeeName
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
  if (json.statuscode !== 200) {
    throw new Error(`API call (apikey=${apikey}) failed: ${json.message}`);
  }

  return typeof json.content === "string" ? JSON.parse(json.content) : json.content;
}

export async function fetchKoenigData(year: number, month: number): Promise<KoenigMonthData> {
  const baseUrl = process.env.RMS_BASE_URL!;
  const userName = process.env.RMS_USERNAME!;
  const userPassword = getRmsPassword();
  const userRole = process.env.RMS_ROLE ?? "PMS";

  // Step 1: Authenticate once — reuse tokens for both calls
  const tokenRes = await fetch(`${baseUrl}/api/Kites/Operator/GetToken`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userName, userPassword, userRole }),
  });
  const tokenData = await tokenRes.json();
  if (tokenData.statuscode !== 200) {
    throw new Error(`Auth failed: ${tokenData.message}`);
  }
  const { accessToken, deviceToken } = tokenData.content;

  const lastDay = new Date(year, month, 0).getDate();
  const from = `01-${MONTHS[month]}-${year}`;
  const to = `${lastDay}-${MONTHS[month]}-${year}`;

  // Step 2a: Headcount data (apikey=1)
  const headcountRows = await callCommonEndpoint(baseUrl, accessToken, deviceToken, "1", from, to);
  if (!headcountRows?.length) throw new Error("No headcount data returned from API");
  const hc = headcountRows[0];

  // Step 2b: PA/PIP data (apikey=2)
  let pa_pip_exits = 0;
  try {
    const pipRows = await callCommonEndpoint(baseUrl, accessToken, deviceToken, "2", from, to);
    if (pipRows?.length) {
      // rowCount = number of employees returned = PA/PIP count for the period
      pa_pip_exits = pipRows.length;
    }
  } catch {
    // PA/PIP data is non-critical — default to 0 if unavailable
    pa_pip_exits = 0;
  }

  return {
    Opening_Head_Count: hc.Opening_Head_Count,
    Closing_Head_Count: hc.Closing_Head_Count,
    Total_Joiners: hc.Total_Joiners,
    Total_Exits: hc.Total_Exits,
    Total_Exits_Voluntary: hc.Total_Exits_Voluntary,
    Total_Exits_InVoluntary: hc.Total_Exits_InVoluntary,
    pa_pip_exits,
  };
}

export function hasRmsConfig(): boolean {
  return !!(
    process.env.RMS_BASE_URL &&
    process.env.RMS_USERNAME &&
    (process.env.RMS_PASSWORD_P1 || process.env.RMS_PASSWORD)
  );
}

// ─── Employee exits (apikey=31) ───────────────────────────────────────────────

export type Department = "Sales" | "Training Delivery Inhouse" | "Other";

export const SALES_DEPARTMENTS = new Set([
  "Sales", "Corporate Sales", "Domestic Sales", "International Sales",
  "Pre Sales", "Retail Sales", "Sales Coordinator",
]);

export function getDeptGroup(department: string): Department {
  if (SALES_DEPARTMENTS.has(department)) return "Sales";
  if (department === "Training Delivery Inhouse") return "Training Delivery Inhouse";
  return "Other";
}

export interface EmployeeDirectoryRecord {
  empCode: number;
  name: string;
  designation: string;
  department: string;
  doj: string;
  dor: string;
  lwd: string;
  exitType: string;
  paPipStatus: string;
}

export interface EmployeeExitRecord {
  empCode: number;
  name: string;
  designation: string;
  department: Department;
  doj: string;
  dor: string;
  lwd: string;
  exitType: string;
  paPipStatus: string;
}


export async function fetchEmployeeExits(
  year: number,
  month: number
): Promise<EmployeeExitRecord[]> {
  const baseUrl = process.env.RMS_BASE_URL!;
  const userName = process.env.ATTRITION_RMS_USERNAME ?? "Tanya";
  const userPassword = process.env.ATTRITION_RMS_PASSWORD ?? "Tanya@123";
  const userRole = process.env.ATTRITION_RMS_ROLE ?? "Attrition";

  const tokenRes = await fetch(`${baseUrl}/api/Kites/Operator/GetToken`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userName, userPassword, userRole }),
  });
  const tokenData = await tokenRes.json();
  if (tokenData.statuscode !== 200) {
    throw new Error(`Auth failed (attrition): ${tokenData.message}`);
  }
  const { accessToken, deviceToken } = tokenData.content;

  const url = new URL(`${baseUrl}/api/Kites/Operator/common`);
  url.searchParams.set("apikey", "31");
  url.searchParams.set("accessToken", accessToken);
  url.searchParams.set("deviceToken", deviceToken);

  const res = await fetch(url.toString(), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      EmpCode: "",
      PIPStatus: "",
      ExitType: "",
      Month: String(month),
      Year: String(year),
    }),
  });

  const json = await res.json();
  if (json.statuscode !== 200) {
    throw new Error(`Employee exits API failed: ${json.message}`);
  }

  const rows: any[] =
    typeof json.content === "string" ? JSON.parse(json.content) : (json.content ?? []);

  return rows.map((row: any) => ({
    empCode: row["Emp Code"],
    name: row["Name"] ?? "",
    designation: row["Designation"] ?? "",
    department: getDeptGroup(row["Department"] ?? ""),
    doj: row["DOJ"] ?? "",
    dor: row["DOR"] ?? "",
    lwd: row["LWD"] ?? "",
    exitType: row["Type of Exit"] ?? "",
    paPipStatus: row["PA/PIP Status"] ?? "",
  }));
}

export async function fetchAllEmployees(): Promise<EmployeeDirectoryRecord[]> {
  const baseUrl = process.env.RMS_BASE_URL!;
  const userName = process.env.ATTRITION_RMS_USERNAME ?? "Tanya";
  const userPassword = process.env.ATTRITION_RMS_PASSWORD ?? "Tanya@123";
  const userRole = process.env.ATTRITION_RMS_ROLE ?? "Attrition";

  const tokenRes = await fetch(`${baseUrl}/api/Kites/Operator/GetToken`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userName, userPassword, userRole }),
  });
  const tokenData = await tokenRes.json();
  if (tokenData.statuscode !== 200) {
    throw new Error(`Auth failed (attrition): ${tokenData.message}`);
  }
  const { accessToken, deviceToken } = tokenData.content;

  const url = new URL(`${baseUrl}/api/Kites/Operator/common`);
  url.searchParams.set("apikey", "31");
  url.searchParams.set("accessToken", accessToken);
  url.searchParams.set("deviceToken", deviceToken);

  const res = await fetch(url.toString(), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ EmpCode: "", PIPStatus: "", ExitType: "", Month: "", Year: "" }),
  });

  const json = await res.json();
  if (json.statuscode !== 200) {
    throw new Error(`Employee directory API failed: ${json.message}`);
  }

  const rows: any[] =
    typeof json.content === "string" ? JSON.parse(json.content) : (json.content ?? []);

  return rows.map((row: any) => ({
    empCode: row["Emp Code"],
    name: row["Name"] ?? "",
    designation: row["Designation"] ?? "",
    department: row["Department"] ?? "",
    doj: row["DOJ"] ?? "",
    dor: row["DOR"] ?? "",
    lwd: row["LWD"] ?? "",
    exitType: row["Type of Exit"] ?? "",
    paPipStatus: row["PA/PIP Status"] ?? "",
  }));
}
