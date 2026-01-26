import { v } from "convex/values";
import { query, mutation } from "./_generated/server";

// Query: List labels for a workspace
export const listByWorkspace = query({
  args: { workspaceId: v.id("workspaces") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("labels")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
  },
});

// Mutation: Create a label
export const create = mutation({
  args: {
    name: v.string(),
    color: v.string(),
    workspaceId: v.id("workspaces"),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("labels", {
      name: args.name,
      color: args.color,
      workspaceId: args.workspaceId,
    });
  },
});

// Mutation: Delete a label and remove from all tasks
export const remove = mutation({
  args: { id: v.id("labels") },
  handler: async (ctx, args) => {
    const taskLabels = await ctx.db
      .query("task_labels")
      .withIndex("by_label", (q) => q.eq("labelId", args.id))
      .collect();

    for (const tl of taskLabels) {
      await ctx.db.delete(tl._id);
    }

    await ctx.db.delete(args.id);
  },
});
