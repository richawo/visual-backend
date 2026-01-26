import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { internal } from "./_generated/api";

// Query: List tasks for a project
export const listByProject = query({
  args: {
    projectId: v.id("projects"),
    status: v.optional(
      v.union(
        v.literal("backlog"),
        v.literal("todo"),
        v.literal("in_progress"),
        v.literal("review"),
        v.literal("done"),
        v.literal("cancelled")
      )
    ),
  },
  handler: async (ctx, args) => {
    let tasks;
    if (args.status) {
      tasks = await ctx.db
        .query("tasks")
        .withIndex("by_project_status", (q) =>
          q.eq("projectId", args.projectId).eq("status", args.status!)
        )
        .collect();
    } else {
      tasks = await ctx.db
        .query("tasks")
        .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
        .collect();
    }

    // Enrich with assignee info and labels
    const enriched = await Promise.all(
      tasks.map(async (task) => {
        const assignee = task.assigneeId
          ? await ctx.db.get(task.assigneeId)
          : null;
        const reporter = await ctx.db.get(task.reporterId);

        const taskLabels = await ctx.db
          .query("task_labels")
          .withIndex("by_task", (q) => q.eq("taskId", task._id))
          .collect();

        const labels = await Promise.all(
          taskLabels.map((tl) => ctx.db.get(tl.labelId))
        );

        const commentCount = (
          await ctx.db
            .query("comments")
            .withIndex("by_task", (q) => q.eq("taskId", task._id))
            .collect()
        ).length;

        return {
          ...task,
          assignee,
          reporter,
          labels: labels.filter(Boolean),
          commentCount,
        };
      })
    );

    return enriched;
  },
});

// Query: Get tasks assigned to a member
export const listByAssignee = query({
  args: { assigneeId: v.id("members") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("tasks")
      .withIndex("by_assignee", (q) => q.eq("assigneeId", args.assigneeId))
      .collect();
  },
});

// Query: Get a single task with full details
export const getWithDetails = query({
  args: { id: v.id("tasks") },
  handler: async (ctx, args) => {
    const task = await ctx.db.get(args.id);
    if (!task) return null;

    const assignee = task.assigneeId
      ? await ctx.db.get(task.assigneeId)
      : null;
    const reporter = await ctx.db.get(task.reporterId);

    const comments = await ctx.db
      .query("comments")
      .withIndex("by_task", (q) => q.eq("taskId", args.id))
      .order("desc")
      .collect();

    const enrichedComments = await Promise.all(
      comments.map(async (c) => {
        const author = await ctx.db.get(c.authorId);
        return { ...c, authorName: author?.name ?? "Unknown" };
      })
    );

    const activity = await ctx.db
      .query("activity")
      .withIndex("by_task", (q) => q.eq("taskId", args.id))
      .order("desc")
      .collect();

    const enrichedActivity = await Promise.all(
      activity.map(async (a) => {
        const member = await ctx.db.get(a.memberId);
        return { ...a, memberName: member?.name ?? "Unknown" };
      })
    );

    return {
      ...task,
      assignee,
      reporter,
      comments: enrichedComments,
      activity: enrichedActivity,
    };
  },
});

// Mutation: Create a new task
export const create = mutation({
  args: {
    title: v.string(),
    description: v.optional(v.string()),
    projectId: v.id("projects"),
    assigneeId: v.optional(v.id("members")),
    reporterId: v.id("members"),
    priority: v.union(
      v.literal("urgent"),
      v.literal("high"),
      v.literal("medium"),
      v.literal("low")
    ),
    dueDate: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const taskId = await ctx.db.insert("tasks", {
      title: args.title,
      description: args.description,
      projectId: args.projectId,
      assigneeId: args.assigneeId,
      reporterId: args.reporterId,
      status: "backlog",
      priority: args.priority,
      dueDate: args.dueDate,
      createdAt: now,
      updatedAt: now,
    });

    // Log activity
    await ctx.scheduler.runAfter(0, internal.activityLog.record, {
      taskId,
      memberId: args.reporterId,
      action: "created",
      details: `Created task "${args.title}"`,
    });

    return taskId;
  },
});

// Mutation: Update task status (workflow transition)
export const updateStatus = mutation({
  args: {
    id: v.id("tasks"),
    status: v.union(
      v.literal("backlog"),
      v.literal("todo"),
      v.literal("in_progress"),
      v.literal("review"),
      v.literal("done"),
      v.literal("cancelled")
    ),
    memberId: v.id("members"),
  },
  handler: async (ctx, args) => {
    const task = await ctx.db.get(args.id);
    if (!task) throw new Error("Task not found");

    const updates: Record<string, unknown> = {
      status: args.status,
      updatedAt: Date.now(),
    };

    if (args.status === "done") {
      updates.completedAt = Date.now();
    }

    await ctx.db.patch(args.id, updates);

    // Log the status change
    await ctx.scheduler.runAfter(0, internal.activityLog.record, {
      taskId: args.id,
      memberId: args.memberId,
      action: "status_changed",
      details: `Changed status from "${task.status}" to "${args.status}"`,
    });

    // Notify assignee if task moved to review
    if (args.status === "review" && task.assigneeId) {
      await ctx.scheduler.runAfter(0, internal.notifications.notifyReview, {
        taskId: args.id,
        assigneeId: task.assigneeId,
      });
    }
  },
});

// Mutation: Assign a task to a member
export const assign = mutation({
  args: {
    id: v.id("tasks"),
    assigneeId: v.id("members"),
    memberId: v.id("members"),
  },
  handler: async (ctx, args) => {
    const assignee = await ctx.db.get(args.assigneeId);
    if (!assignee) throw new Error("Assignee not found");

    await ctx.db.patch(args.id, {
      assigneeId: args.assigneeId,
      updatedAt: Date.now(),
    });

    await ctx.scheduler.runAfter(0, internal.activityLog.record, {
      taskId: args.id,
      memberId: args.memberId,
      action: "assigned",
      details: `Assigned to ${assignee.name}`,
    });
  },
});

// Mutation: Update task priority
export const updatePriority = mutation({
  args: {
    id: v.id("tasks"),
    priority: v.union(
      v.literal("urgent"),
      v.literal("high"),
      v.literal("medium"),
      v.literal("low")
    ),
    memberId: v.id("members"),
  },
  handler: async (ctx, args) => {
    const task = await ctx.db.get(args.id);
    if (!task) throw new Error("Task not found");

    await ctx.db.patch(args.id, {
      priority: args.priority,
      updatedAt: Date.now(),
    });

    await ctx.scheduler.runAfter(0, internal.activityLog.record, {
      taskId: args.id,
      memberId: args.memberId,
      action: "priority_changed",
      details: `Changed priority from "${task.priority}" to "${args.priority}"`,
    });
  },
});

// Mutation: Add a comment to a task
export const addComment = mutation({
  args: {
    taskId: v.id("tasks"),
    authorId: v.id("members"),
    content: v.string(),
  },
  handler: async (ctx, args) => {
    const commentId = await ctx.db.insert("comments", {
      taskId: args.taskId,
      authorId: args.authorId,
      content: args.content,
      createdAt: Date.now(),
    });

    await ctx.db.patch(args.taskId, { updatedAt: Date.now() });

    await ctx.scheduler.runAfter(0, internal.activityLog.record, {
      taskId: args.taskId,
      memberId: args.authorId,
      action: "commented",
      details: `Added a comment`,
    });

    return commentId;
  },
});

// Mutation: Add label to a task
export const addLabel = mutation({
  args: {
    taskId: v.id("tasks"),
    labelId: v.id("labels"),
  },
  handler: async (ctx, args) => {
    // Check for duplicate
    const existing = await ctx.db
      .query("task_labels")
      .withIndex("by_task", (q) => q.eq("taskId", args.taskId))
      .collect();

    if (existing.some((tl) => tl.labelId === args.labelId)) return;

    return await ctx.db.insert("task_labels", {
      taskId: args.taskId,
      labelId: args.labelId,
    });
  },
});

// Mutation: Remove label from a task
export const removeLabel = mutation({
  args: {
    taskId: v.id("tasks"),
    labelId: v.id("labels"),
  },
  handler: async (ctx, args) => {
    const taskLabels = await ctx.db
      .query("task_labels")
      .withIndex("by_task", (q) => q.eq("taskId", args.taskId))
      .collect();

    const match = taskLabels.find((tl) => tl.labelId === args.labelId);
    if (match) {
      await ctx.db.delete(match._id);
    }
  },
});

// Mutation: Delete a task and all related data
export const remove = mutation({
  args: { id: v.id("tasks") },
  handler: async (ctx, args) => {
    // Delete comments
    const comments = await ctx.db
      .query("comments")
      .withIndex("by_task", (q) => q.eq("taskId", args.id))
      .collect();
    for (const c of comments) {
      await ctx.db.delete(c._id);
    }

    // Delete activity
    const activity = await ctx.db
      .query("activity")
      .withIndex("by_task", (q) => q.eq("taskId", args.id))
      .collect();
    for (const a of activity) {
      await ctx.db.delete(a._id);
    }

    // Delete labels
    const labels = await ctx.db
      .query("task_labels")
      .withIndex("by_task", (q) => q.eq("taskId", args.id))
      .collect();
    for (const l of labels) {
      await ctx.db.delete(l._id);
    }

    await ctx.db.delete(args.id);
  },
});
