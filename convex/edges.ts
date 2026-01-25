import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const listByProject = query({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("edges")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .collect();
  },
});

export const listBySource = query({
  args: { sourceNodeId: v.id("nodes") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("edges")
      .withIndex("by_source", (q) => q.eq("sourceNodeId", args.sourceNodeId))
      .collect();
  },
});

export const listByTarget = query({
  args: { targetNodeId: v.id("nodes") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("edges")
      .withIndex("by_target", (q) => q.eq("targetNodeId", args.targetNodeId))
      .collect();
  },
});

export const create = mutation({
  args: {
    projectId: v.id("projects"),
    sourceNodeId: v.id("nodes"),
    targetNodeId: v.id("nodes"),
    type: v.union(
      v.literal("calls"),
      v.literal("queries"),
      v.literal("mutates"),
      v.literal("schedules"),
      v.literal("uses")
    ),
    label: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("edges", args);
  },
});

export const createMany = mutation({
  args: {
    edges: v.array(
      v.object({
        projectId: v.id("projects"),
        sourceNodeId: v.id("nodes"),
        targetNodeId: v.id("nodes"),
        type: v.union(
          v.literal("calls"),
          v.literal("queries"),
          v.literal("mutates"),
          v.literal("schedules"),
          v.literal("uses")
        ),
        label: v.optional(v.string()),
      })
    ),
  },
  handler: async (ctx, args) => {
    const ids: string[] = [];
    for (const edge of args.edges) {
      const id = await ctx.db.insert("edges", edge);
      ids.push(id);
    }
    return ids;
  },
});
