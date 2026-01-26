import { v } from "convex/values";
import { query, mutation } from "./_generated/server";

// Query: List projects for a workspace
export const listByWorkspace = query({
  args: { workspaceId: v.id("workspaces") },
  handler: async (ctx, args) => {
    const projects = await ctx.db
      .query("projects")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    // Enrich with task counts
    const enriched = await Promise.all(
      projects.map(async (project) => {
        const tasks = await ctx.db
          .query("tasks")
          .withIndex("by_project", (q) => q.eq("projectId", project._id))
          .collect();

        const doneTasks = tasks.filter((t) => t.status === "done").length;

        return {
          ...project,
          totalTasks: tasks.length,
          completedTasks: doneTasks,
          progress: tasks.length > 0 ? Math.round((doneTasks / tasks.length) * 100) : 0,
        };
      })
    );

    return enriched.filter((p) => !p.archived);
  },
});

// Query: Get project with details
export const getWithDetails = query({
  args: { id: v.id("projects") },
  handler: async (ctx, args) => {
    const project = await ctx.db.get(args.id);
    if (!project) return null;

    const lead = project.leadId ? await ctx.db.get(project.leadId) : null;

    const tasks = await ctx.db
      .query("tasks")
      .withIndex("by_project", (q) => q.eq("projectId", args.id))
      .collect();

    const statusCounts = {
      backlog: 0,
      todo: 0,
      in_progress: 0,
      review: 0,
      done: 0,
      cancelled: 0,
    };

    for (const task of tasks) {
      statusCounts[task.status]++;
    }

    return { ...project, lead, statusCounts, totalTasks: tasks.length };
  },
});

// Mutation: Create a new project
export const create = mutation({
  args: {
    name: v.string(),
    description: v.optional(v.string()),
    color: v.string(),
    workspaceId: v.id("workspaces"),
    leadId: v.optional(v.id("members")),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("projects", {
      name: args.name,
      description: args.description,
      color: args.color,
      workspaceId: args.workspaceId,
      leadId: args.leadId,
      archived: false,
      createdAt: Date.now(),
    });
  },
});

// Mutation: Update project
export const update = mutation({
  args: {
    id: v.id("projects"),
    name: v.optional(v.string()),
    description: v.optional(v.string()),
    color: v.optional(v.string()),
    leadId: v.optional(v.id("members")),
  },
  handler: async (ctx, args) => {
    const { id, ...updates } = args;
    const filtered = Object.fromEntries(
      Object.entries(updates).filter(([_, v]) => v !== undefined)
    );
    await ctx.db.patch(id, filtered);
  },
});

// Mutation: Archive a project
export const archive = mutation({
  args: { id: v.id("projects") },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.id, { archived: true });
  },
});
