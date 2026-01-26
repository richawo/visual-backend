import type { Node, Edge } from "@xyflow/react";

// Node types matching our Convex schema
export type ConvexNodeType =
  | "query"
  | "mutation"
  | "action"
  | "internalQuery"
  | "internalMutation"
  | "internalAction"
  | "httpAction"
  | "helper"
  | "component"; // UI component that uses Convex hooks

// Database operation stored on a node
export interface DbOperationEntry {
  operation: "query" | "get" | "insert" | "patch" | "delete" | "replace";
  table?: string;
  lineNumber: number;
}

// Data stored in each React Flow node
export interface ConvexNodeData extends Record<string, unknown> {
  label: string;
  type: ConvexNodeType;
  filePath: string;
  lineNumber: number;
  args?: string;
  returns?: string;
  description?: string;
  dbOperations?: DbOperationEntry[];
}

// Our custom node type for React Flow
export type ConvexNode = Node<ConvexNodeData, ConvexNodeType>;

// Edge types
export type ConvexEdgeType = "calls" | "queries" | "mutates" | "schedules" | "uses";

// Data stored in each React Flow edge
export interface ConvexEdgeData extends Record<string, unknown> {
  type: ConvexEdgeType;
  label?: string;
}

// Our custom edge type for React Flow
export type ConvexEdge = Edge<ConvexEdgeData>;

// Colors for each node type
export const NODE_COLORS: Record<ConvexNodeType, { bg: string; border: string; text: string }> = {
  query: {
    bg: "bg-blue-50 dark:bg-blue-950",
    border: "border-blue-300 dark:border-blue-700",
    text: "text-blue-700 dark:text-blue-300",
  },
  mutation: {
    bg: "bg-orange-50 dark:bg-orange-950",
    border: "border-orange-300 dark:border-orange-700",
    text: "text-orange-700 dark:text-orange-300",
  },
  action: {
    bg: "bg-purple-50 dark:bg-purple-950",
    border: "border-purple-300 dark:border-purple-700",
    text: "text-purple-700 dark:text-purple-300",
  },
  internalQuery: {
    bg: "bg-blue-50/50 dark:bg-blue-950/50",
    border: "border-blue-200 dark:border-blue-800 border-dashed",
    text: "text-blue-600 dark:text-blue-400",
  },
  internalMutation: {
    bg: "bg-orange-50/50 dark:bg-orange-950/50",
    border: "border-orange-200 dark:border-orange-800 border-dashed",
    text: "text-orange-600 dark:text-orange-400",
  },
  internalAction: {
    bg: "bg-purple-50/50 dark:bg-purple-950/50",
    border: "border-purple-200 dark:border-purple-800 border-dashed",
    text: "text-purple-600 dark:text-purple-400",
  },
  httpAction: {
    bg: "bg-green-50 dark:bg-green-950",
    border: "border-green-300 dark:border-green-700",
    text: "text-green-700 dark:text-green-300",
  },
  helper: {
    bg: "bg-zinc-50 dark:bg-zinc-900",
    border: "border-zinc-300 dark:border-zinc-700",
    text: "text-zinc-600 dark:text-zinc-400",
  },
  component: {
    bg: "bg-cyan-50 dark:bg-cyan-950",
    border: "border-cyan-300 dark:border-cyan-700",
    text: "text-cyan-700 dark:text-cyan-300",
  },
};

// Edge styles
export const EDGE_STYLES: Record<ConvexEdgeType, { stroke: string; strokeDasharray?: string; animated: boolean }> = {
  calls: {
    stroke: "#6b7280", // gray-500
    animated: false,
  },
  queries: {
    stroke: "#3b82f6", // blue-500
    animated: false,
  },
  mutates: {
    stroke: "#f97316", // orange-500
    animated: false,
  },
  schedules: {
    stroke: "#8b5cf6", // purple-500
    strokeDasharray: "5,5",
    animated: true,
  },
  uses: {
    stroke: "#06b6d4", // cyan-500
    strokeDasharray: "3,3",
    animated: false,
  },
};

// Group information
export interface NodeGroup {
  id: string;
  label: string;
  filePath: string;
  nodeIds: string[];
  position: { x: number; y: number };
  width: number;
  height: number;
}
