import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // Projects table - one entry per uploaded codebase
  projects: defineTable({
    name: v.string(),
    uploadedAt: v.number(),
    status: v.union(
      v.literal("processing"),
      v.literal("ready"),
      v.literal("error")
    ),
    errorMessage: v.optional(v.string()),
    fileCount: v.optional(v.number()),
  }),

  // Nodes table - each Convex function or UI component becomes a node
  nodes: defineTable({
    projectId: v.id("projects"),

    // Identity
    name: v.string(),
    filePath: v.string(),
    lineNumber: v.number(),

    // Type classification
    type: v.union(
      v.literal("query"),
      v.literal("mutation"),
      v.literal("action"),
      v.literal("internalQuery"),
      v.literal("internalMutation"),
      v.literal("internalAction"),
      v.literal("helper"),
      v.literal("component") // UI component that uses Convex hooks
    ),

    // React Flow positioning
    position: v.object({
      x: v.number(),
      y: v.number(),
    }),

    // Optional metadata
    description: v.optional(v.string()),
    args: v.optional(v.string()),
    returns: v.optional(v.string()),

    // Database operations detected in this function
    dbOperations: v.optional(v.array(v.object({
      operation: v.union(v.literal("query"), v.literal("get"), v.literal("insert"), v.literal("patch"), v.literal("delete"), v.literal("replace")),
      table: v.optional(v.string()),
      lineNumber: v.number(),
    }))),
  }).index("by_project", ["projectId"]),

  // Edges table - relationships between nodes
  edges: defineTable({
    projectId: v.id("projects"),

    // Connection
    sourceNodeId: v.id("nodes"),
    targetNodeId: v.id("nodes"),

    // Edge type
    type: v.union(
      v.literal("calls"),
      v.literal("queries"),
      v.literal("mutates"),
      v.literal("schedules"),
      v.literal("uses") // Component uses a Convex function via hook
    ),

    // Optional label
    label: v.optional(v.string()),
  })
    .index("by_project", ["projectId"])
    .index("by_source", ["sourceNodeId"])
    .index("by_target", ["targetNodeId"]),

  // Store analyzed source code snippets
  codeSnippets: defineTable({
    nodeId: v.id("nodes"),
    code: v.string(),
  }).index("by_node", ["nodeId"]),

  // LLM-generated descriptive names for file groups
  groupSummaries: defineTable({
    projectId: v.id("projects"),
    filePath: v.string(),
    summary: v.string(),
  }).index("by_project", ["projectId"]),
});
