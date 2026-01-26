import { v } from "convex/values";
import { internalMutation, internalAction } from "./_generated/server";
import { api } from "./_generated/api";

// Internal Mutation: Notify assignee when task is moved to review
export const notifyReview = internalMutation({
  args: {
    taskId: v.id("tasks"),
    assigneeId: v.id("members"),
  },
  handler: async (ctx, args) => {
    const task = await ctx.db.get(args.taskId);
    const assignee = await ctx.db.get(args.assigneeId);

    if (!task || !assignee) return;

    // In a real app, this would push a notification
    console.log(
      `Notification: Task "${task.title}" is ready for review, assigned to ${assignee.name}`
    );
  },
});

// Internal Action: Send weekly digest email
export const sendWeeklyDigest = internalAction({
  args: { memberId: v.id("members") },
  handler: async (ctx, args) => {
    const tasks = await ctx.runQuery(api.tasks.listByAssignee, {
      assigneeId: args.memberId,
    });

    const member = await ctx.runQuery(api.members.get, { id: args.memberId });
    if (!member) return;

    const pending = tasks.filter(
      (t) => t.status !== "done" && t.status !== "cancelled"
    );
    const overdue = pending.filter(
      (t) => t.dueDate && t.dueDate < Date.now()
    );

    console.log(
      `Weekly digest for ${member.name}: ${pending.length} pending, ${overdue.length} overdue`
    );

    return {
      sent: true,
      pendingCount: pending.length,
      overdueCount: overdue.length,
    };
  },
});
