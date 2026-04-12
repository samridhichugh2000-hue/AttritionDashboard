import { getDb, initDb } from "./db";

export interface HeadcountRecord {
  id: number;
  year: number;
  month: number;
  opening_hc: number;
  new_joiners: number;
  exited_employees: number;
  voluntary_exits: number;
  involuntary_exits: number;
  pa_pip_exits: number;
  closing_hc: number;
  avg_hc: number;
  attrition_pct: number;
  voluntary_attrition_pct: number;
  is_overridden: boolean;
  rms_synced_at: number | null;
}

export interface AuditLogRecord {
  id: number;
  year: number;
  month: number;
  field_name: string;
  original_value: number;
  overridden_value: number;
  overridden_at: number;
  overridden_by: string;
}

function computeFields(
  opening_hc: number,
  new_joiners: number,
  exited_employees: number,
  voluntary_exits: number
) {
  const closing_hc = opening_hc + new_joiners - exited_employees;
  const avg_hc = (opening_hc + closing_hc) / 2;
  const attrition_pct = avg_hc > 0 ? (exited_employees * 100) / avg_hc : 0;
  const voluntary_attrition_pct =
    avg_hc > 0 ? (voluntary_exits * 100) / avg_hc : 0;
  return { closing_hc, avg_hc, attrition_pct, voluntary_attrition_pct };
}

function rowToRecord(row: Record<string, unknown>): HeadcountRecord {
  return {
    id: row.id as number,
    year: row.year as number,
    month: row.month as number,
    opening_hc: row.opening_hc as number,
    new_joiners: row.new_joiners as number,
    exited_employees: row.exited_employees as number,
    voluntary_exits: row.voluntary_exits as number,
    involuntary_exits: row.involuntary_exits as number,
    pa_pip_exits: row.pa_pip_exits as number,
    closing_hc: row.closing_hc as number,
    avg_hc: row.avg_hc as number,
    attrition_pct: row.attrition_pct as number,
    voluntary_attrition_pct: row.voluntary_attrition_pct as number,
    is_overridden: (row.is_overridden as number) === 1,
    rms_synced_at: (row.rms_synced_at as number | null) ?? null,
  };
}

export async function listAll(): Promise<HeadcountRecord[]> {
  await initDb();
  const db = getDb();
  const result = await db.execute(
    "SELECT * FROM monthly_headcount WHERE (year > 2026 OR (year = 2026 AND month >= 1)) ORDER BY year ASC, month ASC"
  );
  return result.rows.map((r) => rowToRecord(r as Record<string, unknown>));
}

export async function getByYearMonth(
  year: number,
  month: number
): Promise<HeadcountRecord | null> {
  await initDb();
  const db = getDb();
  const result = await db.execute({
    sql: "SELECT * FROM monthly_headcount WHERE year = ? AND month = ?",
    args: [year, month],
  });
  if (result.rows.length === 0) return null;
  return rowToRecord(result.rows[0] as Record<string, unknown>);
}

export async function upsertFromRMS(args: {
  year: number;
  month: number;
  opening_hc: number;
  new_joiners: number;
  exited_employees: number;
  voluntary_exits: number;
  involuntary_exits: number;
  pa_pip_exits: number;
}): Promise<void> {
  await initDb();
  const db = getDb();
  const existing = await getByYearMonth(args.year, args.month);

  if (existing && existing.is_overridden) {
    // Preserve overrides, only refresh pa_pip_exits and sync timestamp
    await db.execute({
      sql: "UPDATE monthly_headcount SET pa_pip_exits = ?, rms_synced_at = ? WHERE year = ? AND month = ?",
      args: [args.pa_pip_exits, Date.now(), args.year, args.month],
    });
    return;
  }

  const computed = computeFields(
    args.opening_hc,
    args.new_joiners,
    args.exited_employees,
    args.voluntary_exits
  );

  if (existing) {
    await db.execute({
      sql: `UPDATE monthly_headcount SET
        opening_hc = ?, new_joiners = ?, exited_employees = ?,
        voluntary_exits = ?, involuntary_exits = ?, pa_pip_exits = ?,
        closing_hc = ?, avg_hc = ?, attrition_pct = ?,
        voluntary_attrition_pct = ?, rms_synced_at = ?
        WHERE year = ? AND month = ?`,
      args: [
        args.opening_hc, args.new_joiners, args.exited_employees,
        args.voluntary_exits, args.involuntary_exits, args.pa_pip_exits,
        computed.closing_hc, computed.avg_hc, computed.attrition_pct,
        computed.voluntary_attrition_pct, Date.now(),
        args.year, args.month,
      ],
    });
  } else {
    await db.execute({
      sql: `INSERT INTO monthly_headcount
        (year, month, opening_hc, new_joiners, exited_employees, voluntary_exits,
         involuntary_exits, pa_pip_exits, closing_hc, avg_hc, attrition_pct,
         voluntary_attrition_pct, is_overridden, rms_synced_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`,
      args: [
        args.year, args.month, args.opening_hc, args.new_joiners,
        args.exited_employees, args.voluntary_exits, args.involuntary_exits,
        args.pa_pip_exits, computed.closing_hc, computed.avg_hc,
        computed.attrition_pct, computed.voluntary_attrition_pct, Date.now(),
      ],
    });
  }
}

export async function overrideField(args: {
  year: number;
  month: number;
  field_name: string;
  new_value: number;
  overridden_by: string;
}): Promise<void> {
  await initDb();
  const db = getDb();
  const { year, month, field_name, new_value, overridden_by } = args;

  const record = await getByYearMonth(year, month);
  if (!record) throw new Error(`No record for ${year}-${month}`);

  const originalValue = record[field_name as keyof HeadcountRecord] as number;

  const updated = { ...record, [field_name]: new_value };
  const computed = computeFields(
    updated.opening_hc,
    updated.new_joiners,
    updated.exited_employees,
    updated.voluntary_exits
  );

  const allowedFields = [
    "new_joiners", "voluntary_exits", "involuntary_exits",
    "pa_pip_exits", "opening_hc", "exited_employees",
  ];
  if (!allowedFields.includes(field_name)) {
    throw new Error(`Field ${field_name} is not overridable`);
  }

  await db.execute({
    sql: `UPDATE monthly_headcount SET
      ${field_name} = ?,
      closing_hc = ?, avg_hc = ?, attrition_pct = ?,
      voluntary_attrition_pct = ?, is_overridden = 1
      WHERE year = ? AND month = ?`,
    args: [
      new_value,
      computed.closing_hc, computed.avg_hc, computed.attrition_pct,
      computed.voluntary_attrition_pct,
      year, month,
    ],
  });

  await db.execute({
    sql: `INSERT INTO override_audit_log
      (year, month, field_name, original_value, overridden_value, overridden_at, overridden_by)
      VALUES (?, ?, ?, ?, ?, ?, ?)`,
    args: [year, month, field_name, originalValue, new_value, Date.now(), overridden_by],
  });

  // Cascade: recalculate subsequent months' opening_hc
  await cascadeUpdate(year, month, computed.closing_hc);
}

async function cascadeUpdate(
  fromYear: number,
  fromMonth: number,
  newClosingHc: number
): Promise<void> {
  const db = getDb();
  const allRecords = await listAll();

  const subsequent = allRecords.filter((r) => {
    if (r.year > fromYear) return true;
    if (r.year === fromYear && r.month > fromMonth) return true;
    return false;
  });

  let prevClosing = newClosingHc;
  for (const rec of subsequent) {
    const computed = computeFields(
      prevClosing,
      rec.new_joiners,
      rec.exited_employees,
      rec.voluntary_exits
    );
    await db.execute({
      sql: `UPDATE monthly_headcount SET
        opening_hc = ?, closing_hc = ?, avg_hc = ?,
        attrition_pct = ?, voluntary_attrition_pct = ?
        WHERE year = ? AND month = ?`,
      args: [
        prevClosing, computed.closing_hc, computed.avg_hc,
        computed.attrition_pct, computed.voluntary_attrition_pct,
        rec.year, rec.month,
      ],
    });
    prevClosing = computed.closing_hc;
  }
}

export async function listAuditLog(): Promise<AuditLogRecord[]> {
  await initDb();
  const db = getDb();
  const result = await db.execute(
    "SELECT * FROM override_audit_log ORDER BY overridden_at DESC"
  );
  return result.rows.map((r) => {
    const row = r as Record<string, unknown>;
    return {
      id: row.id as number,
      year: row.year as number,
      month: row.month as number,
      field_name: row.field_name as string,
      original_value: row.original_value as number,
      overridden_value: row.overridden_value as number,
      overridden_at: row.overridden_at as number,
      overridden_by: row.overridden_by as string,
    };
  });
}
