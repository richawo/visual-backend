# Tech Deep Dive

## 1. TSMorph (The Code Reader)

### What It Does
TSMorph reads TypeScript files and turns them into a tree structure you can walk through. It's like turning a sentence into parts: subject, verb, object.

### The Tree (AST = Abstract Syntax Tree)
```
Your Code:
  export const getUsers = query(() => db.query("users"))

Becomes a tree:
  └── ExportDeclaration
      └── VariableDeclaration (name: "getUsers")
          └── CallExpression (function: "query")
              └── ArrowFunction
                  └── CallExpression (function: "db.query")
                      └── StringLiteral ("users")
```

### Key TSMorph Concepts

| Concept | What It Is | Example |
|---------|-----------|---------|
| `Project` | Container for all files | `new Project()` |
| `SourceFile` | One .ts file | `project.addSourceFilesAtPaths("*.ts")` |
| `Node` | Any piece of code | Variable, function, import, etc. |
| `SyntaxKind` | Type of node | `SyntaxKind.CallExpression` |

### Finding Convex Functions
```typescript
// Pattern to detect:
export const functionName = query(...)  // or mutation, action

// What to look for in AST:
1. ExportDeclaration with VariableDeclaration
2. Variable initialized with CallExpression
3. CallExpression where function is "query", "mutation", or "action"
```

---

## 2. React Flow (The Diagram Library)

### Core Concepts

| Concept | What It Is |
|---------|-----------|
| `Node` | A box on the diagram |
| `Edge` | A line connecting two boxes |
| `Handle` | Connection points on nodes |
| `Viewport` | The visible area (pan/zoom) |

### Node Structure
```typescript
{
  id: "unique-id",
  type: "query" | "mutation" | "action" | "custom",
  position: { x: 100, y: 200 },
  data: { label: "getUsers", file: "users.ts" }
}
```

### Edge Structure
```typescript
{
  id: "edge-1",
  source: "node-1",      // where arrow starts
  target: "node-2",      // where arrow ends
  type: "smoothstep",    // line style
  label: "calls"         // optional text on line
}
```

### Custom Nodes
You can create custom React components for nodes to show:
- Different colors for query/mutation/action
- Icons
- Expand/collapse behavior
- Metadata on hover

---

## 3. Convex (The Database + Backend)

### Why Convex for This Project?

1. **Real-time by default** - When graph updates, UI updates automatically
2. **TypeScript native** - Full type safety end-to-end
3. **No server management** - Just define functions and schema
4. **The spec requires it** - It's part of the challenge!

### The Three Function Types

```typescript
// QUERY - Read data (like SELECT in SQL)
export const getNodes = query({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("nodes")
      .filter(q => q.eq(q.field("projectId"), args.projectId))
      .collect();
  }
});

// MUTATION - Write data (like INSERT/UPDATE/DELETE)
export const createNode = mutation({
  args: { name: v.string(), type: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db.insert("nodes", args);
  }
});

// ACTION - External calls, long tasks
export const analyzeCode = action({
  args: { code: v.string() },
  handler: async (ctx, args) => {
    // Can call external APIs
    // Can call mutations to save results
  }
});
```

### Convex in Next.js

```
Your App
    │
    ├── /convex/           ← Backend functions live here
    │   ├── schema.ts      ← Database tables
    │   ├── nodes.ts       ← Node queries/mutations
    │   └── projects.ts    ← Project queries/mutations
    │
    └── /app/              ← Frontend
        └── page.tsx       ← Uses useQuery(), useMutation()
```

---

## 4. How They Connect

```
┌──────────────────────────────────────────────────────────┐
│                    USER UPLOADS ZIP                       │
└──────────────────────────────────────────────────────────┘
                           │
                           ▼
┌──────────────────────────────────────────────────────────┐
│  NEXT.JS API ROUTE                                        │
│  - Receives file                                          │
│  - Extracts zip                                           │
│  - Finds convex/ folder                                   │
└──────────────────────────────────────────────────────────┘
                           │
                           ▼
┌──────────────────────────────────────────────────────────┐
│  TSMORPH ANALYZER                                         │
│  - Parses each .ts file                                   │
│  - Walks AST to find:                                     │
│    • query/mutation/action exports                        │
│    • db.query(), db.insert() calls                        │
│    • function-to-function calls                           │
│  - Outputs: list of functions + relationships             │
└──────────────────────────────────────────────────────────┘
                           │
                           ▼
┌──────────────────────────────────────────────────────────┐
│  GRAPH BUILDER                                            │
│  - Converts to React Flow format:                         │
│    • Functions → Nodes                                    │
│    • Relationships → Edges                                │
│  - Calculates positions (layout algorithm)                │
└──────────────────────────────────────────────────────────┘
                           │
                           ▼
┌──────────────────────────────────────────────────────────┐
│  CONVEX MUTATIONS                                         │
│  - Saves nodes to nodes table                             │
│  - Saves edges to edges table                             │
│  - Creates project record                                 │
└──────────────────────────────────────────────────────────┘
                           │
                           ▼
┌──────────────────────────────────────────────────────────┐
│  REACT FLOW UI                                            │
│  - useQuery() loads nodes/edges from Convex               │
│  - Renders interactive diagram                            │
│  - Real-time updates if data changes                      │
└──────────────────────────────────────────────────────────┘
```

---

## 5. Key Patterns to Recognize

### Convex Function Signatures
```typescript
// These are what you're looking for in uploaded code:

import { query, mutation, action } from "./_generated/server";

export const something = query({ ... });
export const something = mutation({ ... });
export const something = action({ ... });

// Also internal versions:
import { internalQuery, internalMutation, internalAction } from "./_generated/server";
```

### Database Operations
```typescript
// READ operations (in queries)
ctx.db.get(id)                    // Get one by ID
ctx.db.query("tableName")         // Get many

// WRITE operations (in mutations)
ctx.db.insert("tableName", data)  // Create
ctx.db.patch(id, changes)         // Update
ctx.db.replace(id, newData)       // Replace
ctx.db.delete(id)                 // Delete
```

### Function Calls
```typescript
// Calling other Convex functions
ctx.runQuery(api.module.functionName, args)
ctx.runMutation(api.module.functionName, args)
ctx.runAction(api.module.functionName, args)

// Internal calls
ctx.runQuery(internal.module.functionName, args)
```
