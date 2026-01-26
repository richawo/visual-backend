import { v } from "convex/values";
import { query, mutation } from "./_generated/server";

// Query: Get member by ID
export const get = query({
  args: { id: v.id("members") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

// Query: List members for a workspace
export const listByWorkspace = query({
  args: { workspaceId: v.id("workspaces") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("members")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
  },
});

// Mutation: Invite a member to workspace
export const invite = mutation({
  args: {
    name: v.string(),
    email: v.string(),
    workspaceId: v.id("workspaces"),
    role: v.optional(v.union(v.literal("admin"), v.literal("member"))),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("members")
      .withIndex("by_email", (q) => q.eq("email", args.email))
      .first();

    if (existing) throw new Error("Member already exists");

    return await ctx.db.insert("members", {
      name: args.name,
      email: args.email,
      role: args.role ?? "member",
      workspaceId: args.workspaceId,
      createdAt: Date.now(),
    });
  },
});

// Mutation: Update member role
export const updateRole = mutation({
  args: {
    id: v.id("members"),
    role: v.union(v.literal("admin"), v.literal("member")),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.id, { role: args.role });
  },
});

// Mutation: Remove member from workspace
export const remove = mutation({
  args: { id: v.id("members") },
  handler: async (ctx, args) => {
    // Unassign from all tasks
    const tasks = await ctx.db
      .query("tasks")
      .withIndex("by_assignee", (q) => q.eq("assigneeId", args.id))
      .collect();

    for (const task of tasks) {
      await ctx.db.patch(task._id, { assigneeId: undefined });
    }

    await ctx.db.delete(args.id);
  },
});
