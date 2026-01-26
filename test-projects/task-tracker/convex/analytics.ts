import { v } from "convex/values";
import { action } from "./_generated/server";
import { api } from "./_generated/api";

// Action: Generate project analytics report
export const projectReport = action({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    const project = await ctx.runQuery(api.projects.getWithDetails, {
      id: args.projectId,
    });

    if (!project) throw new Error("Project not found");

    const tasks = await ctx.runQuery(api.tasks.listByProject, {
      projectId: args.projectId,
    });

    const avgCompletionTime = tasks
      .filter((t) => t.completedAt && t.createdAt)
      .map((t) => t.completedAt! - t.createdAt)
      .reduce((sum, time, _, arr) => sum + time / arr.length, 0);

    const priorityBreakdown = {
      urgent: tasks.filter((t) => t.priority === "urgent").length,
      high: tasks.filter((t) => t.priority === "high").length,
      medium: tasks.filter((t) => t.priority === "medium").length,
      low: tasks.filter((t) => t.priority === "low").length,
    };

    return {
      projectName: project.name,
      statusCounts: project.statusCounts,
      totalTasks: project.totalTasks,
      avgCompletionTimeMs: avgCompletionTime,
      priorityBreakdown,
    };
  },
});

// Action: Generate member productivity report
export const memberReport = action({
  args: { memberId: v.id("members") },
  handler: async (ctx, args) => {
    const member = await ctx.runQuery(api.members.get, { id: args.memberId });
    if (!member) throw new Error("Member not found");

    const tasks = await ctx.runQuery(api.tasks.listByAssignee, {
      assigneeId: args.memberId,
    });

    const activity = await ctx.runQuery(api.activityLog.getByMember, {
      memberId: args.memberId,
    });

    const completedTasks = tasks.filter((t) => t.status === "done").length;
    const inProgressTasks = tasks.filter((t) => t.status === "in_progress").length;

    return {
      memberName: member.name,
      totalAssigned: tasks.length,
      completed: completedTasks,
      inProgress: inProgressTasks,
      recentActivityCount: activity.length,
      completionRate:
        tasks.length > 0
          ? Math.round((completedTasks / tasks.length) * 100)
          : 0,
    };
  },
});
