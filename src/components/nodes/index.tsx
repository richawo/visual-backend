"use client";

import { BaseNode } from "./BaseNode";
import type { NodeTypes } from "@xyflow/react";

// Export all node types for React Flow
// Each type uses the same BaseNode component since styling is data-driven
export const nodeTypes: NodeTypes = {
  query: BaseNode,
  mutation: BaseNode,
  action: BaseNode,
  internalQuery: BaseNode,
  internalMutation: BaseNode,
  internalAction: BaseNode,
  httpAction: BaseNode,
  helper: BaseNode,
};

export { BaseNode };
