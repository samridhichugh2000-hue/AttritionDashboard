import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  monthly_headcount: defineTable({
    year: v.number(),
    month: v.number(), // 1–12
    opening_hc: v.number(),
    new_joiners: v.number(),
    exited_employees: v.number(),
    voluntary_exits: v.number(),
    involuntary_exits: v.number(),
    pa_pip_exits: v.number(),
    closing_hc: v.number(),
    avg_hc: v.number(),
    attrition_pct: v.number(),
    voluntary_attrition_pct: v.number(),
    is_overridden: v.boolean(),
    rms_synced_at: v.optional(v.number()), // Unix timestamp
  })
    .index("by_year_month", ["year", "month"]),

  override_audit_log: defineTable({
    monthly_headcount_id: v.id("monthly_headcount"),
    year: v.number(),
    month: v.number(),
    field_name: v.string(),
    original_value: v.number(),
    overridden_value: v.number(),
    overridden_at: v.number(), // Unix timestamp
    overridden_by: v.string(),
  })
    .index("by_headcount_id", ["monthly_headcount_id"])
    .index("by_year_month", ["year", "month"]),
});
