# Code Examples

## 1. TSMorph: Finding Convex Functions

```typescript
// lib/analyzer/parser.ts
import { Project, SyntaxKind, Node } from "ts-morph";

interface ConvexFunction {
  name: string;
  type: "query" | "mutation" | "action" | "internalQuery" | "internalMutation" | "internalAction";
  filePath: string;
  lineNumber: number;
  code: string;
}

export function parseConvexFiles(files: Record<string, string>): ConvexFunction[] {
  const project = new Project({ useInMemoryFileSystem: true });
  const functions: ConvexFunction[] = [];

  // Add all files to the project
  for (const [path, content] of Object.entries(files)) {
    if (path.endsWith(".ts") || path.endsWith(".tsx")) {
      project.createSourceFile(path, content);
    }
  }

  // Analyze each file
  for (const sourceFile of project.getSourceFiles()) {
    const filePath = sourceFile.getFilePath();

    // Find all variable declarations with exports
    sourceFile.getVariableDeclarations().forEach((varDecl) => {
      // Check if it's exported
      const varStatement = varDecl.getVariableStatement();
      if (!varStatement?.isExported()) return;

      // Get the initializer (right side of =)
      const initializer = varDecl.getInitializer();
      if (!initializer || !Node.isCallExpression(initializer)) return;

      // Check if it's a Convex function type
      const funcName = initializer.getExpression().getText();
      const convexTypes = ["query", "mutation", "action", "internalQuery", "internalMutation", "internalAction"];

      if (convexTypes.includes(funcName)) {
        functions.push({
          name: varDecl.getName(),
          type: funcName as ConvexFunction["type"],
          filePath,
          lineNumber: varDecl.getStartLineNumber(),
          code: varDecl.getText(),
        });
      }
    });
  }

  return functions;
}
```

---

## 2. TSMorph: Finding Function Calls

```typescript
// lib/analyzer/call-finder.ts
import { Project, SyntaxKind, Node } from "ts-morph";

interface FunctionCall {
  caller: string;       // Function making the call
  callee: string;       // Function being called
  callType: "runQuery" | "runMutation" | "runAction" | "direct";
}

export function findCalls(
  files: Record<string, string>,
  knownFunctions: string[]
): FunctionCall[] {
  const project = new Project({ useInMemoryFileSystem: true });
  const calls: FunctionCall[] = [];

  for (const [path, content] of Object.entries(files)) {
    project.createSourceFile(path, content);
  }

  for (const sourceFile of project.getSourceFiles()) {
    sourceFile.forEachDescendant((node) => {
      // Look for call expressions like ctx.runQuery(...)
      if (Node.isCallExpression(node)) {
        const expression = node.getExpression();

        // Check for ctx.runQuery, ctx.runMutation, ctx.runAction
        if (Node.isPropertyAccessExpression(expression)) {
          const methodName = expression.getName();

          if (["runQuery", "runMutation", "runAction"].includes(methodName)) {
            const args = node.getArguments();
            if (args.length > 0) {
              // Parse api.module.function or internal.module.function
              const target = extractFunctionReference(args[0].getText());
              if (target && knownFunctions.includes(target)) {
                const caller = findEnclosingFunction(node);
                if (caller) {
                  calls.push({
                    caller,
                    callee: target,
                    callType: methodName as FunctionCall["callType"],
                  });
                }
              }
            }
          }
        }
      }
    });
  }

  return calls;
}

function extractFunctionReference(text: string): string | null {
  // api.users.getUser -> getUser
  // internal.users.getUser -> getUser
  const match = text.match(/(?:api|internal)\.(\w+)\.(\w+)/);
  return match ? match[2] : null;
}

function findEnclosingFunction(node: Node): string | null {
  let current = node.getParent();
  while (current) {
    if (Node.isVariableDeclaration(current)) {
      return current.getName();
    }
    current = current.getParent();
  }
  return null;
}
```

---

## 3. TSMorph: Finding Database Operations

```typescript
// lib/analyzer/db-finder.ts

interface DbOperation {
  functionName: string;
  table: string;
  operation: "query" | "get" | "insert" | "patch" | "replace" | "delete";
}

export function findDbOperations(files: Record<string, string>): DbOperation[] {
  const operations: DbOperation[] = [];
  // ... similar pattern to above

  // Look for patterns like:
  // ctx.db.query("users")
  // ctx.db.get(id)
  // ctx.db.insert("users", data)
  // ctx.db.patch(id, changes)

  return operations;
}
```

---

## 4. Graph Building

```typescript
// lib/analyzer/graph-builder.ts

interface GraphNode {
  id: string;
  name: string;
  type: string;
  filePath: string;
  lineNumber: number;
  position: { x: number; y: number };
}

interface GraphEdge {
  id: string;
  source: string;
  target: string;
  type: "calls" | "queries" | "mutates";
}

export function buildGraph(
  functions: ConvexFunction[],
  calls: FunctionCall[],
  dbOps: DbOperation[]
): { nodes: GraphNode[]; edges: GraphEdge[] } {
  // Create nodes for each function
  const nodes: GraphNode[] = functions.map((fn, index) => ({
    id: `node-${fn.name}`,
    name: fn.name,
    type: fn.type,
    filePath: fn.filePath,
    lineNumber: fn.lineNumber,
    position: { x: 0, y: 0 },  // Will be calculated by layout
  }));

  // Create edges for calls
  const edges: GraphEdge[] = calls.map((call, index) => ({
    id: `edge-${index}`,
    source: `node-${call.caller}`,
    target: `node-${call.callee}`,
    type: "calls",
  }));

  // Add edges for DB operations (optional: create table nodes)
  // ...

  return { nodes, edges };
}
```

---

## 5. Layout Algorithm (Simple Grid)

```typescript
// lib/analyzer/layout.ts

export function calculateLayout(
  nodes: GraphNode[],
  edges: GraphEdge[]
): GraphNode[] {
  // Group by type
  const queries = nodes.filter(n => n.type === "query");
  const mutations = nodes.filter(n => n.type === "mutation");
  const actions = nodes.filter(n => n.type === "action");

  const COLUMN_WIDTH = 300;
  const ROW_HEIGHT = 100;

  // Position queries on the left
  queries.forEach((node, i) => {
    node.position = { x: 0, y: i * ROW_HEIGHT };
  });

  // Mutations in the middle
  mutations.forEach((node, i) => {
    node.position = { x: COLUMN_WIDTH, y: i * ROW_HEIGHT };
  });

  // Actions on the right
  actions.forEach((node, i) => {
    node.position = { x: COLUMN_WIDTH * 2, y: i * ROW_HEIGHT };
  });

  return [...queries, ...mutations, ...actions];
}
```

---

## 6. React Flow Component

```typescript
// components/FlowDiagram.tsx
"use client";

import ReactFlow, {
  Node,
  Edge,
  Controls,
  Background,
  MiniMap,
} from "reactflow";
import "reactflow/dist/style.css";

import { QueryNode, MutationNode, ActionNode } from "./CustomNodes";

const nodeTypes = {
  query: QueryNode,
  mutation: MutationNode,
  action: ActionNode,
};

interface FlowDiagramProps {
  nodes: Node[];
  edges: Edge[];
}

export function FlowDiagram({ nodes, edges }: FlowDiagramProps) {
  return (
    <div style={{ width: "100%", height: "100vh" }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        fitView
      >
        <Controls />
        <MiniMap />
        <Background />
      </ReactFlow>
    </div>
  );
}
```

---

## 7. Custom Node Component

```typescript
// components/CustomNodes.tsx
import { Handle, Position } from "reactflow";

interface NodeData {
  label: string;
  filePath: string;
  lineNumber: number;
  description?: string;
}

export function QueryNode({ data }: { data: NodeData }) {
  return (
    <div className="bg-blue-100 border-2 border-blue-500 rounded-lg p-4 min-w-[150px]">
      <Handle type="target" position={Position.Top} />

      <div className="text-xs text-blue-600 font-semibold">QUERY</div>
      <div className="text-lg font-bold">{data.label}</div>
      <div className="text-xs text-gray-500">{data.filePath}:{data.lineNumber}</div>

      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}

export function MutationNode({ data }: { data: NodeData }) {
  return (
    <div className="bg-orange-100 border-2 border-orange-500 rounded-lg p-4 min-w-[150px]">
      <Handle type="target" position={Position.Top} />

      <div className="text-xs text-orange-600 font-semibold">MUTATION</div>
      <div className="text-lg font-bold">{data.label}</div>
      <div className="text-xs text-gray-500">{data.filePath}:{data.lineNumber}</div>

      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}

export function ActionNode({ data }: { data: NodeData }) {
  return (
    <div className="bg-purple-100 border-2 border-purple-500 rounded-lg p-4 min-w-[150px]">
      <Handle type="target" position={Position.Top} />

      <div className="text-xs text-purple-600 font-semibold">ACTION</div>
      <div className="text-lg font-bold">{data.label}</div>
      <div className="text-xs text-gray-500">{data.filePath}:{data.lineNumber}</div>

      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}
```

---

## 8. Upload Component

```typescript
// components/UploadZone.tsx
"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";

export function UploadZone() {
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const router = useRouter();

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const files = e.dataTransfer.files;
    if (files.length === 0) return;

    const file = files[0];
    if (!file.name.endsWith(".zip")) {
      alert("Please upload a .zip file");
      return;
    }

    setIsUploading(true);

    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch("/api/upload", {
      method: "POST",
      body: formData,
    });

    const result = await response.json();

    if (result.projectId) {
      router.push(`/project/${result.projectId}`);
    } else {
      alert(result.error || "Upload failed");
    }

    setIsUploading(false);
  }, [router]);

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      className={`
        border-2 border-dashed rounded-xl p-12 text-center
        transition-colors cursor-pointer
        ${isDragging ? "border-blue-500 bg-blue-50" : "border-gray-300"}
        ${isUploading ? "opacity-50" : ""}
      `}
    >
      {isUploading ? (
        <p>Uploading...</p>
      ) : (
        <>
          <p className="text-lg">Drop your project .zip here</p>
          <p className="text-sm text-gray-500 mt-2">
            Must contain a convex/ folder
          </p>
        </>
      )}
    </div>
  );
}
```
