import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const listByProject = query({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("groupSummaries")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .collect();
  },
});

export const createMany = mutation({
  args: {
    summaries: v.array(
      v.object({
        projectId: v.id("projects"),
        filePath: v.string(),
        summary: v.string(),
      })
    ),
  },
  handler: async (ctx, args) => {
    for (const summary of args.summaries) {
      await ctx.db.insert("groupSummaries", summary);
    }
  },
});
