import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

// Helper: compute derived fields — always uses formula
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

// Query: get all monthly headcount records sorted by year/month
export const listAll = query({
  args: {},
  handler: async (ctx) => {
    const records = await ctx.db
      .query("monthly_headcount")
      .withIndex("by_year_month")
      .order("asc")
      .collect();
    return records;
  },
});

// Query: get a specific month
export const getByYearMonth = query({
  args: { year: v.number(), month: v.number() },
  handler: async (ctx, { year, month }) => {
    return await ctx.db
      .query("monthly_headcount")
      .withIndex("by_year_month", (q) => q.eq("year", year).eq("month", month))
      .unique();
  },
});

// Mutation: seed the first month manually
export const seedFirstMonth = mutation({
  args: {
    year: v.number(),
    month: v.number(),
    opening_hc: v.number(),
    new_joiners: v.number(),
    exited_employees: v.number(),
    voluntary_exits: v.number(),
    involuntary_exits: v.number(),
    pa_pip_exits: v.number(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("monthly_headcount")
      .withIndex("by_year_month", (q) =>
        q.eq("year", args.year).eq("month", args.month)
      )
      .unique();

    const computed = computeFields(
      args.opening_hc,
      args.new_joiners,
      args.exited_employees,
      args.voluntary_exits
    );

    if (existing) {
      await ctx.db.patch(existing._id, {
        ...args,
        ...computed,
        is_overridden: false,
        rms_synced_at: Date.now(),
      });
      return existing._id;
    }

    return await ctx.db.insert("monthly_headcount", {
      ...args,
      ...computed,
      is_overridden: false,
      rms_synced_at: Date.now(),
    });
  },
});

// Mutation: upsert from RMS sync (won't overwrite overridden fields)
// closing_hc is accepted directly from the API when available
export const upsertFromRMS = mutation({
  args: {
    year: v.number(),
    month: v.number(),
    opening_hc: v.number(),
    new_joiners: v.number(),
    exited_employees: v.number(),
    voluntary_exits: v.number(),
    involuntary_exits: v.number(),
    pa_pip_exits: v.number(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("monthly_headcount")
      .withIndex("by_year_month", (q) =>
        q.eq("year", args.year).eq("month", args.month)
      )
      .unique();

    if (existing && existing.is_overridden) {
      // Preserve manual overrides for editable fields,
      // but always refresh API-only fields (pa_pip_exits, rms_synced_at)
      await ctx.db.patch(existing._id, {
        pa_pip_exits: args.pa_pip_exits,
        rms_synced_at: Date.now(),
      });
      return existing._id;
    }

    // Always use Opening HC directly from the API.
    const opening_hc = args.opening_hc;

    const computed = computeFields(
      opening_hc,
      args.new_joiners,
      args.exited_employees,
      args.voluntary_exits
    );

    const record = {
      year: args.year,
      month: args.month,
      opening_hc,
      new_joiners: args.new_joiners,
      exited_employees: args.exited_employees,
      voluntary_exits: args.voluntary_exits,
      involuntary_exits: args.involuntary_exits,
      pa_pip_exits: args.pa_pip_exits,
      ...computed,
      rms_synced_at: Date.now(),
    };

    if (existing) {
      await ctx.db.patch(existing._id, record);
      return existing._id;
    }

    return await ctx.db.insert("monthly_headcount", {
      ...record,
      is_overridden: false,
    });
  },
});

// Mutation: manual override with cascade
export const overrideField = mutation({
  args: {
    year: v.number(),
    month: v.number(),
    field_name: v.union(
      v.literal("new_joiners"),
      v.literal("voluntary_exits"),
      v.literal("involuntary_exits"),
      v.literal("pa_pip_exits"),
      v.literal("opening_hc"),
      v.literal("exited_employees")
    ),
    new_value: v.number(),
    overridden_by: v.string(),
  },
  handler: async (ctx, { year, month, field_name, new_value, overridden_by }) => {
    const record = await ctx.db
      .query("monthly_headcount")
      .withIndex("by_year_month", (q) => q.eq("year", year).eq("month", month))
      .unique();

    if (!record) throw new Error(`No record for ${year}-${month}`);

    const originalValue = record[field_name as keyof typeof record] as number;

    // Apply override
    const updated = {
      ...record,
      [field_name]: new_value,
    };
    const computed = computeFields(
      updated.opening_hc,
      updated.new_joiners,
      updated.exited_employees,
      updated.voluntary_exits
    );

    await ctx.db.patch(record._id, {
      [field_name]: new_value,
      ...computed,
      is_overridden: true,
    });

    // Log audit
    await ctx.db.insert("override_audit_log", {
      monthly_headcount_id: record._id,
      year,
      month,
      field_name,
      original_value: originalValue,
      overridden_value: new_value,
      overridden_at: Date.now(),
      overridden_by,
    });

    // Cascade: recalculate subsequent months' opening_hc
    const newClosingHc = computed.closing_hc;
    await cascadeUpdate(ctx, year, month, newClosingHc);
  },
});

// Helper: cascade opening HC update to subsequent months
async function cascadeUpdate(
  ctx: any,
  fromYear: number,
  fromMonth: number,
  newClosingHc: number
) {
  // Get all records after this month, sorted
  const allRecords = await ctx.db
    .query("monthly_headcount")
    .withIndex("by_year_month")
    .order("asc")
    .collect();

  // Find records after this month
  const subsequent = allRecords.filter((r: any) => {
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
    await ctx.db.patch(rec._id, {
      opening_hc: prevClosing,
      ...computed,
    });
    prevClosing = computed.closing_hc;
  }
}
