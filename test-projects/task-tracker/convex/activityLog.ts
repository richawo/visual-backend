import { v } from "convex/values";
import { query, internalMutation, internalQuery, internalAction } from "./_generated/server";
import { internal } from "./_generated/api";

// Query: Get activity feed for a task
export const getByTask = query({
  args: { taskId: v.id("tasks") },
  handler: async (ctx, args) => {
    const activity = await ctx.db
      .query("activity")
      .withIndex("by_task", (q) => q.eq("taskId", args.taskId))
      .order("desc")
      .collect();

    return await Promise.all(
      activity.map(async (a) => {
        const member = await ctx.db.get(a.memberId);
        return { ...a, memberName: member?.name ?? "Unknown" };
      })
    );
  },
});

// Query: Get activity feed for a member
export const getByMember = query({
  args: { memberId: v.id("members") },
  handler: async (ctx, args) => {
    const activity = await ctx.db
      .query("activity")
      .withIndex("by_member", (q) => q.eq("memberId", args.memberId))
      .order("desc")
      .take(50);

    return await Promise.all(
      activity.map(async (a) => {
        const task = await ctx.db.get(a.taskId);
        return { ...a, taskTitle: task?.title ?? "Deleted task" };
      })
    );
  },
});

// Internal Mutation: Record an activity entry
export const record = internalMutation({
  args: {
    taskId: v.id("tasks"),
    memberId: v.id("members"),
    action: v.string(),
    details: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("activity", {
      taskId: args.taskId,
      memberId: args.memberId,
      action: args.action,
      details: args.details,
      createdAt: Date.now(),
    });
  },
});

// Internal Query: Get old activity entries
export const getOlderThan = internalQuery({
  args: { cutoff: v.number() },
  handler: async (ctx, args) => {
    const all = await ctx.db.query("activity").collect();
    return all.filter((a) => a.createdAt < args.cutoff);
  },
});

// Internal Mutation: Delete an activity entry
export const deleteOne = internalMutation({
  args: { id: v.id("activity") },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.id);
  },
});

// Internal Action: Cleanup old activity entries
export const cleanup = internalAction({
  args: { daysOld: v.number() },
  handler: async (ctx, args) => {
    const cutoff = Date.now() - args.daysOld * 24 * 60 * 60 * 1000;
    const oldEntries = await ctx.runQuery(internal.activityLog.getOlderThan, {
      cutoff,
    });

    for (const entry of oldEntries) {
      await ctx.runMutation(internal.activityLog.deleteOne, { id: entry._id });
    }

    return { deleted: oldEntries.length };
  },
});
