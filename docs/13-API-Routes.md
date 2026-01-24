# API Routes

## Overview

```
/api
├── /upload          POST - Upload zip/folder
├── /analyze         POST - Trigger analysis (internal)
└── /projects
    └── /[id]
        └── /reanalyze  POST - Re-run analysis
```

---

## 1. Upload Endpoint

**Route:** `POST /api/upload`

**Purpose:** Accept uploaded project files

### Request
```typescript
// FormData with file
const formData = new FormData();
formData.append("file", zipFile);
formData.append("name", "my-project");  // optional

fetch("/api/upload", {
  method: "POST",
  body: formData,
});
```

### Response
```typescript
// Success
{
  "projectId": "j57x...",
  "status": "processing",
  "message": "Upload received, analysis started"
}

// Error
{
  "error": "No convex folder found in uploaded files"
}
```

### Implementation Sketch
```typescript
// app/api/upload/route.ts
import { NextRequest, NextResponse } from "next/server";
import JSZip from "jszip";
import { ConvexHttpClient } from "convex/browser";
import { api } from "@/convex/_generated/api";

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const file = formData.get("file") as File;
  const name = formData.get("name") as string || file.name;

  // 1. Read file
  const buffer = await file.arrayBuffer();

  // 2. Unzip if needed
  let files: Map<string, string>;
  if (file.name.endsWith(".zip")) {
    const zip = await JSZip.loadAsync(buffer);
    files = await extractTextFiles(zip);
  } else {
    // Handle folder upload (via webkitdirectory)
    files = await handleFolderUpload(formData);
  }

  // 3. Find convex folder
  const convexFiles = filterConvexFiles(files);
  if (convexFiles.size === 0) {
    return NextResponse.json(
      { error: "No convex folder found" },
      { status: 400 }
    );
  }

  // 4. Create project in Convex
  const client = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);
  const projectId = await client.mutation(api.projects.create, {
    name,
    status: "processing",
  });

  // 5. Trigger analysis (could be action or separate process)
  await client.action(api.analyzer.analyzeProject, {
    projectId,
    files: Object.fromEntries(convexFiles),
  });

  return NextResponse.json({
    projectId,
    status: "processing",
    message: "Upload received, analysis started",
  });
}
```

---

## 2. Analysis (Convex Action)

Analysis happens inside a Convex action, not an API route.

```typescript
// convex/analyzer.ts
import { action } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";

export const analyzeProject = action({
  args: {
    projectId: v.id("projects"),
    files: v.record(v.string(), v.string()),  // path -> content
  },
  handler: async (ctx, args) => {
    try {
      // 1. Parse files with TSMorph
      const analysis = await parseConvexFiles(args.files);

      // 2. Build graph
      const { nodes, edges } = buildGraph(analysis);

      // 3. Calculate layout positions
      const positionedNodes = calculateLayout(nodes, edges);

      // 4. Save to database
      for (const node of positionedNodes) {
        await ctx.runMutation(internal.nodes.create, {
          projectId: args.projectId,
          ...node,
        });
      }

      for (const edge of edges) {
        await ctx.runMutation(internal.edges.create, {
          projectId: args.projectId,
          ...edge,
        });
      }

      // 5. Mark project as ready
      await ctx.runMutation(internal.projects.updateStatus, {
        projectId: args.projectId,
        status: "ready",
      });

    } catch (error) {
      await ctx.runMutation(internal.projects.updateStatus, {
        projectId: args.projectId,
        status: "error",
        errorMessage: String(error),
      });
    }
  },
});
```

---

## 3. Convex Queries (Frontend Data Fetching)

These aren't API routes - they're Convex queries used directly in React.

```typescript
// convex/projects.ts
export const get = query({
  args: { id: v.id("projects") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

export const list = query({
  handler: async (ctx) => {
    return await ctx.db.query("projects").order("desc").collect();
  },
});

// convex/nodes.ts
export const byProject = query({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("nodes")
      .withIndex("by_project", q => q.eq("projectId", args.projectId))
      .collect();
  },
});

// convex/edges.ts
export const byProject = query({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("edges")
      .withIndex("by_project", q => q.eq("projectId", args.projectId))
      .collect();
  },
});
```

---

## 4. Frontend Usage

```typescript
// app/project/[id]/page.tsx
"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";

export default function ProjectPage({ params }: { params: { id: string } }) {
  const projectId = params.id as Id<"projects">;

  const project = useQuery(api.projects.get, { id: projectId });
  const nodes = useQuery(api.nodes.byProject, { projectId });
  const edges = useQuery(api.edges.byProject, { projectId });

  if (!project || !nodes || !edges) {
    return <Loading />;
  }

  if (project.status === "processing") {
    return <ProcessingSpinner />;
  }

  if (project.status === "error") {
    return <ErrorMessage message={project.errorMessage} />;
  }

  // Transform to React Flow format
  const flowNodes = nodes.map(toReactFlowNode);
  const flowEdges = edges.map(toReactFlowEdge);

  return <FlowDiagram nodes={flowNodes} edges={flowEdges} />;
}
```

---

## Error Handling

| Scenario | Response |
|----------|----------|
| No file uploaded | 400: "No file provided" |
| Invalid file type | 400: "Only .zip files accepted" |
| No convex/ folder | 400: "No convex folder found" |
| Parse error | Project status = "error" with message |
| Server error | 500: "Internal server error" |
