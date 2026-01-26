import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const listByProject = query({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("nodes")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .collect();
  },
});

export const get = query({
  args: { id: v.id("nodes") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

export const create = mutation({
  args: {
    projectId: v.id("projects"),
    name: v.string(),
    filePath: v.string(),
    lineNumber: v.number(),
    type: v.union(
      v.literal("query"),
      v.literal("mutation"),
      v.literal("action"),
      v.literal("internalQuery"),
      v.literal("internalMutation"),
      v.literal("internalAction"),
      v.literal("helper"),
      v.literal("component")
    ),
    position: v.object({
      x: v.number(),
      y: v.number(),
    }),
    description: v.optional(v.string()),
    args: v.optional(v.string()),
    returns: v.optional(v.string()),
    dbOperations: v.optional(v.array(v.object({
      operation: v.union(v.literal("query"), v.literal("get"), v.literal("insert"), v.literal("patch"), v.literal("delete"), v.literal("replace")),
      table: v.optional(v.string()),
      lineNumber: v.number(),
    }))),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("nodes", args);
  },
});

export const createMany = mutation({
  args: {
    nodes: v.array(
      v.object({
        projectId: v.id("projects"),
        name: v.string(),
        filePath: v.string(),
        lineNumber: v.number(),
        type: v.union(
          v.literal("query"),
          v.literal("mutation"),
          v.literal("action"),
          v.literal("internalQuery"),
          v.literal("internalMutation"),
          v.literal("internalAction"),
          v.literal("helper"),
          v.literal("component")
        ),
        position: v.object({
          x: v.number(),
          y: v.number(),
        }),
        description: v.optional(v.string()),
        args: v.optional(v.string()),
        returns: v.optional(v.string()),
        dbOperations: v.optional(v.array(v.object({
          operation: v.union(v.literal("query"), v.literal("get"), v.literal("insert"), v.literal("patch"), v.literal("delete"), v.literal("replace")),
          table: v.optional(v.string()),
          lineNumber: v.number(),
        }))),
      })
    ),
  },
  handler: async (ctx, args) => {
    const ids: string[] = [];
    for (const node of args.nodes) {
      const id = await ctx.db.insert("nodes", node);
      ids.push(id);
    }
    return ids;
  },
});

export const updatePosition = mutation({
  args: {
    id: v.id("nodes"),
    position: v.object({
      x: v.number(),
      y: v.number(),
    }),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.id, { position: args.position });
  },
});
