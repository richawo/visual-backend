# Glossary

Simple definitions for all the technical terms in this project.

---

## A

### AST (Abstract Syntax Tree)
A tree representation of code structure. Like diagramming a sentence into subject/verb/object, but for code.

```
Code: const x = 1 + 2

AST:
└── VariableDeclaration
    ├── name: "x"
    └── BinaryExpression
        ├── left: 1
        ├── operator: +
        └── right: 2
```

### Action (Convex)
A Convex function that can do "side effects" - call external APIs, send emails, run long tasks. Unlike queries/mutations, actions aren't atomic.

---

## C

### Convex
A backend-as-a-service platform. Provides database, serverless functions, and real-time sync out of the box. You write TypeScript functions, Convex runs them.

### ctx (Context)
In Convex functions, `ctx` is the context object giving you access to the database (`ctx.db`) and ability to call other functions (`ctx.runQuery`, etc.).

---

## E

### Edge
In graph terminology, a line connecting two nodes. In this project, edges represent function calls or data flow between Convex functions.

### Expo
A framework for building React Native mobile apps. The challenge mentions Expo apps that have Convex backends.

---

## H

### Handle (React Flow)
Connection points on nodes where edges attach. Like electrical terminals - you plug wires (edges) into handles.

---

## M

### Mutation (Convex)
A Convex function that writes to the database. Like INSERT/UPDATE/DELETE in SQL. Mutations are atomic - all changes succeed or all fail.

---

## N

### Node
In graph terminology, a box/circle representing an entity. In this project, each Convex function becomes a node in the diagram.

### Next.js
A React framework for building web applications. Handles routing, server rendering, API routes, and more.

---

## P

### Parse / Parsing
Reading text (code) and converting it to a structured format (AST) that a program can understand and manipulate.

---

## Q

### Query (Convex)
A Convex function that reads from the database. Like SELECT in SQL. Queries are automatically cached and real-time - if data changes, UI updates.

---

## R

### React Flow
A library for building interactive node-based diagrams in React. Used for flowcharts, mind maps, workflow builders, etc.

### Real-time / Reactivity
When data changes on the server, the UI automatically updates without refreshing. Convex does this automatically for queries.

---

## S

### Schema
A definition of your database structure - what tables exist and what fields each table has. In Convex, defined in `schema.ts`.

### Static Analysis
Examining code without running it. This project uses static analysis - we read the code structure, we don't execute it.

---

## T

### TSMorph (ts-morph)
A TypeScript library for reading and manipulating TypeScript/JavaScript code. It parses code into an AST you can walk through.

### TypeScript
JavaScript with types. Helps catch errors before runtime. All Convex functions are written in TypeScript.

---

## V

### Viewport
The visible area of the diagram. React Flow lets you pan (move around) and zoom the viewport.

---

## Z

### Zip
A compressed file format that bundles multiple files into one. Users upload their project as a zip file, which we extract and analyze.

---

## Quick Reference Card

| Term | One-liner |
|------|-----------|
| AST | Code as a tree structure |
| Query | Read from database |
| Mutation | Write to database |
| Action | Do external stuff |
| Node | Box in the diagram |
| Edge | Line connecting boxes |
| TSMorph | Library that reads TypeScript |
| React Flow | Library that draws diagrams |
| Convex | Database + functions in the cloud |
| Static Analysis | Reading code without running it |
