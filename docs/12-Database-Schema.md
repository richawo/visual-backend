# Database Schema

## Convex Schema Definition

```typescript
// convex/schema.ts
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // Projects table - one entry per uploaded codebase
  projects: defineTable({
    name: v.string(),                    // Project name (from folder or user input)
    uploadedAt: v.number(),              // Timestamp
    status: v.union(
      v.literal("processing"),
      v.literal("ready"),
      v.literal("error")
    ),
    errorMessage: v.optional(v.string()), // If status is "error"
    fileCount: v.optional(v.number()),    // How many files were analyzed
  }),

  // Nodes table - each Convex function becomes a node
  nodes: defineTable({
    projectId: v.id("projects"),

    // Identity
    name: v.string(),                     // Function name (e.g., "getUsers")
    filePath: v.string(),                 // Relative path (e.g., "convex/users.ts")
    lineNumber: v.number(),               // Line where function is defined

    // Type classification
    type: v.union(
      v.literal("query"),
      v.literal("mutation"),
      v.literal("action"),
      v.literal("internalQuery"),
      v.literal("internalMutation"),
      v.literal("internalAction"),
      v.literal("helper")                 // Non-exported functions
    ),

    // React Flow positioning
    position: v.object({
      x: v.number(),
      y: v.number(),
    }),

    // Optional metadata
    description: v.optional(v.string()),  // LLM-generated summary
    args: v.optional(v.string()),         // Serialized argument schema
    returns: v.optional(v.string()),      // Return type if detectable

  }).index("by_project", ["projectId"]),

  // Edges table - relationships between nodes
  edges: defineTable({
    projectId: v.id("projects"),

    // Connection
    sourceNodeId: v.id("nodes"),          // Where edge starts
    targetNodeId: v.id("nodes"),          // Where edge ends

    // Edge type
    type: v.union(
      v.literal("calls"),                 // Function calls another function
      v.literal("queries"),               // Function queries a table
      v.literal("mutates"),               // Function mutates a table
      v.literal("schedules"),             // Function schedules another
    ),

    // Optional label
    label: v.optional(v.string()),

  }).index("by_project", ["projectId"])
    .index("by_source", ["sourceNodeId"])
    .index("by_target", ["targetNodeId"]),

  // Optional: Store analyzed source code snippets
  codeSnippets: defineTable({
    nodeId: v.id("nodes"),
    code: v.string(),                     // The actual function code
  }).index("by_node", ["nodeId"]),
});
```

---

## Table Relationships

```
┌─────────────┐
│  projects   │
│─────────────│
│  _id        │◄─────────────┐
│  name       │              │
│  status     │              │
└─────────────┘              │
                             │
       ┌─────────────────────┼─────────────────────┐
       │                     │                     │
       ▼                     ▼                     ▼
┌─────────────┐       ┌─────────────┐       ┌─────────────┐
│   nodes     │       │   edges     │       │ codeSnippets│
│─────────────│       │─────────────│       │─────────────│
│  _id        │◄──┐   │  _id        │       │  _id        │
│  projectId  │   │   │  projectId  │       │  nodeId     │────►
│  name       │   │   │  sourceNodeId│──────►│  code       │
│  type       │   │   │  targetNodeId│──────►└─────────────┘
│  position   │   │   │  type       │
└─────────────┘   │   └─────────────┘
                  │
                  └─── Edges reference nodes
```

---

## Sample Data

### Project
```json
{
  "_id": "j57x...",
  "name": "my-expo-app",
  "uploadedAt": 1706123456789,
  "status": "ready",
  "fileCount": 12
}
```

### Node (Query)
```json
{
  "_id": "k83y...",
  "projectId": "j57x...",
  "name": "getUsers",
  "filePath": "convex/users.ts",
  "lineNumber": 15,
  "type": "query",
  "position": { "x": 100, "y": 200 },
  "description": "Fetches all users from the database"
}
```

### Node (Mutation)
```json
{
  "_id": "m92z...",
  "projectId": "j57x...",
  "name": "createUser",
  "filePath": "convex/users.ts",
  "lineNumber": 28,
  "type": "mutation",
  "position": { "x": 300, "y": 200 }
}
```

### Edge
```json
{
  "_id": "e12a...",
  "projectId": "j57x...",
  "sourceNodeId": "m92z...",
  "targetNodeId": "k83y...",
  "type": "calls",
  "label": "validates before insert"
}
```

---

## Indexes Explained

| Index | Table | Purpose |
|-------|-------|---------|
| `by_project` | nodes | Get all nodes for a project |
| `by_project` | edges | Get all edges for a project |
| `by_source` | edges | Find all edges leaving a node |
| `by_target` | edges | Find all edges entering a node |
| `by_node` | codeSnippets | Get code for a specific node |

---

## React Flow Conversion

When loading from Convex to React Flow:

```typescript
// Convex node → React Flow node
{
  id: node._id,           // Use Convex ID as React Flow ID
  type: node.type,        // "query" | "mutation" | etc.
  position: node.position,
  data: {
    label: node.name,
    filePath: node.filePath,
    lineNumber: node.lineNumber,
    description: node.description,
  }
}

// Convex edge → React Flow edge
{
  id: edge._id,
  source: edge.sourceNodeId,
  target: edge.targetNodeId,
  type: "smoothstep",
  label: edge.label,
  animated: edge.type === "schedules",  // Animated for async
}
```
