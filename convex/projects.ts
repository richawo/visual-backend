import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const list = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("projects").order("desc").collect();
  },
});

export const get = query({
  args: { id: v.id("projects") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

export const create = mutation({
  args: {
    name: v.string(),
  },
  handler: async (ctx, args) => {
    const projectId = await ctx.db.insert("projects", {
      name: args.name,
      uploadedAt: Date.now(),
      status: "processing",
    });
    return projectId;
  },
});

export const updateStatus = mutation({
  args: {
    id: v.id("projects"),
    status: v.union(
      v.literal("processing"),
      v.literal("ready"),
      v.literal("error")
    ),
    errorMessage: v.optional(v.string()),
    fileCount: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const { id, ...updates } = args;
    await ctx.db.patch(id, updates);
  },
});

export const remove = mutation({
  args: { id: v.id("projects") },
  handler: async (ctx, args) => {
    // Delete all related data
    const nodes = await ctx.db
      .query("nodes")
      .withIndex("by_project", (q) => q.eq("projectId", args.id))
      .collect();

    for (const node of nodes) {
      // Delete code snippets for this node
      const snippets = await ctx.db
        .query("codeSnippets")
        .withIndex("by_node", (q) => q.eq("nodeId", node._id))
        .collect();
      for (const snippet of snippets) {
        await ctx.db.delete(snippet._id);
      }
      await ctx.db.delete(node._id);
    }

    // Delete edges
    const edges = await ctx.db
      .query("edges")
      .withIndex("by_project", (q) => q.eq("projectId", args.id))
      .collect();
    for (const edge of edges) {
      await ctx.db.delete(edge._id);
    }

    // Delete project
    await ctx.db.delete(args.id);
  },
});
