import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  workspaces: defineTable({
    name: v.string(),
    slug: v.string(),
    ownerId: v.id("members"),
    createdAt: v.number(),
  }).index("by_slug", ["slug"]),

  members: defineTable({
    name: v.string(),
    email: v.string(),
    avatarUrl: v.optional(v.string()),
    role: v.union(v.literal("owner"), v.literal("admin"), v.literal("member")),
    workspaceId: v.id("workspaces"),
    createdAt: v.number(),
  })
    .index("by_email", ["email"])
    .index("by_workspace", ["workspaceId"]),

  projects: defineTable({
    name: v.string(),
    description: v.optional(v.string()),
    color: v.string(),
    workspaceId: v.id("workspaces"),
    leadId: v.optional(v.id("members")),
    archived: v.boolean(),
    createdAt: v.number(),
  })
    .index("by_workspace", ["workspaceId"])
    .index("by_lead", ["leadId"]),

  tasks: defineTable({
    title: v.string(),
    description: v.optional(v.string()),
    projectId: v.id("projects"),
    assigneeId: v.optional(v.id("members")),
    reporterId: v.id("members"),
    status: v.union(
      v.literal("backlog"),
      v.literal("todo"),
      v.literal("in_progress"),
      v.literal("review"),
      v.literal("done"),
      v.literal("cancelled")
    ),
    priority: v.union(
      v.literal("urgent"),
      v.literal("high"),
      v.literal("medium"),
      v.literal("low")
    ),
    dueDate: v.optional(v.number()),
    completedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_project", ["projectId"])
    .index("by_assignee", ["assigneeId"])
    .index("by_status", ["status"])
    .index("by_project_status", ["projectId", "status"]),

  comments: defineTable({
    taskId: v.id("tasks"),
    authorId: v.id("members"),
    content: v.string(),
    createdAt: v.number(),
  }).index("by_task", ["taskId"]),

  activity: defineTable({
    taskId: v.id("tasks"),
    memberId: v.id("members"),
    action: v.string(),
    details: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_task", ["taskId"])
    .index("by_member", ["memberId"]),

  labels: defineTable({
    name: v.string(),
    color: v.string(),
    workspaceId: v.id("workspaces"),
  }).index("by_workspace", ["workspaceId"]),

  task_labels: defineTable({
    taskId: v.id("tasks"),
    labelId: v.id("labels"),
  })
    .index("by_task", ["taskId"])
    .index("by_label", ["labelId"]),
});
