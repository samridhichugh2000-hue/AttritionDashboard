import { query } from "./_generated/server";
import { v } from "convex/values";

export const listAll = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db
      .query("override_audit_log")
      .order("desc")
      .collect();
  },
});

export const listByMonth = query({
  args: { year: v.number(), month: v.number() },
  handler: async (ctx, { year, month }) => {
    return await ctx.db
      .query("override_audit_log")
      .withIndex("by_year_month", (q) => q.eq("year", year).eq("month", month))
      .order("desc")
      .collect();
  },
});
