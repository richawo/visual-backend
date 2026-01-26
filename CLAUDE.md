# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Visual Backend is a code analysis tool that visualizes Convex backend codebases as interactive dependency graphs. Users upload a ZIP of their Convex project, the analyzer parses TypeScript AST to extract functions and relationships, and results are displayed as an interactive React Flow diagram.

## Development Commands

```bash
npm run dev      # Start Next.js dev server (localhost:3000)
npm run build    # Production build
npm run lint     # Run ESLint
npx convex dev   # Start Convex backend (required alongside Next.js dev)
```

## Tech Stack

- **Next.js 16** with App Router and React 19
- **Convex** for backend database and real-time sync
- **@xyflow/react** (React Flow) for graph visualization
- **ts-morph** for TypeScript AST parsing
- **Dagre** for automatic graph layout
- **Tailwind CSS 4** for styling

## Architecture

### Data Flow

1. User uploads ZIP file via `UploadZone` component
2. Files extracted and sent to `/api/analyze` endpoint
3. Analyzer (`src/lib/analyzer/`) parses all TypeScript files using ts-morph
4. Nodes (functions, components) and edges (relationships) saved to Convex
5. Project page fetches data and renders interactive graph via React Flow

### Key Directories

- `src/lib/analyzer/` - Code analysis engine using ts-morph AST parsing
  - `function-finder.ts` - Extracts Convex functions (query, mutation, action, etc.)
  - `call-resolver.ts` - Traces function calls (runQuery, runMutation, scheduler)
  - `db-detector.ts` - Finds database operations
  - `frontend-parser.ts` - Parses React components for Convex hooks
- `src/lib/graph/` - Graph building and layout
  - `builder.ts` - Converts Convex docs to React Flow nodes/edges
  - `layout.ts` - Dagre-based automatic positioning
- `src/components/flow/` - React Flow visualization components
- `src/components/nodes/` - Custom node type components
- `convex/` - Convex backend (schema, queries, mutations)

### Database Schema (Convex)

Four tables: `projects`, `nodes`, `edges`, `codeSnippets`
- Nodes have types: query, mutation, action, internalQuery, internalMutation, internalAction, helper, component
- Edges have types: calls, queries, mutates, schedules, uses

### View Modes

The graph supports grouped view (nodes grouped by file), expanded view (all nodes visible), and partially expanded states.

## Environment Setup

Copy `.env.local.example` to `.env.local` and set `NEXT_PUBLIC_CONVEX_URL` (get it by running `npx convex dev`).

## Conventions

- Path alias: `@/*` maps to `src/*`
- Client components use `"use client"` directive
- Convex hooks: `useQuery`, `useMutation` from `convex/react`

## Verification

Changes that can be verified visually (UI changes, styling, layout, interactions) MUST be verified using Agent Browser. Do NOT use Playwright directly - use the Agent Browser skill instead. Navigate to `localhost:3000` and confirm the changes work as expected before considering the task complete.
