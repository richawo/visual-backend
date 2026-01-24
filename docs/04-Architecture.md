# Architecture

## High-Level Flow
Upload → Static Analysis → Graph Model → Convex DB → React Flow UI

## Static Analysis
- TSMorph parses TypeScript into AST
- AST walked to find:
  - Convex functions
  - DB calls
  - Function calls

## Data Model
- Node = Convex function or logic group
- Edge = call, DB interaction, or external effect

## Persistence
Convex stores:
- Nodes
- Edges
- Layout state
