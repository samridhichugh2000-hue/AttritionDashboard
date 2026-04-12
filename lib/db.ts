import { createClient } from "@libsql/client";

let _client: ReturnType<typeof createClient> | null = null;

export function getDb() {
  if (!_client) {
    _client = createClient({
      url: process.env.TURSO_DATABASE_URL!,
      authToken: process.env.TURSO_AUTH_TOKEN!,
    });
  }
  return _client;
}

export async function initDb() {
  const db = getDb();
  await db.execute(`
    CREATE TABLE IF NOT EXISTS monthly_headcount (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      year INTEGER NOT NULL,
      month INTEGER NOT NULL,
      opening_hc REAL NOT NULL,
      new_joiners REAL NOT NULL,
      exited_employees REAL NOT NULL,
      voluntary_exits REAL NOT NULL,
      involuntary_exits REAL NOT NULL,
      pa_pip_exits REAL NOT NULL,
      closing_hc REAL NOT NULL,
      avg_hc REAL NOT NULL,
      attrition_pct REAL NOT NULL,
      voluntary_attrition_pct REAL NOT NULL,
      is_overridden INTEGER NOT NULL DEFAULT 0,
      rms_synced_at INTEGER,
      UNIQUE(year, month)
    )
  `);
  await db.execute(`
    CREATE TABLE IF NOT EXISTS override_audit_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      year INTEGER NOT NULL,
      month INTEGER NOT NULL,
      field_name TEXT NOT NULL,
      original_value REAL NOT NULL,
      overridden_value REAL NOT NULL,
      overridden_at INTEGER NOT NULL,
      overridden_by TEXT NOT NULL
    )
  `);
}
