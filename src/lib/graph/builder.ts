import type { Doc, Id } from "../../../convex/_generated/dataModel";
import type { ConvexNode, ConvexEdge, ConvexNodeType, ConvexEdgeType } from "./types";
import type { GroupNodeData } from "@/components/nodes/GroupNode";
import type { Workflow } from "./workflow-detector";
import type { Node, Edge } from "@xyflow/react";
import { EDGE_STYLES } from "./types";
import { autoLayout, applyDagreLayout } from "./layout";
import { groupNodesByFile, getFileName } from "./grouper";

type NodeDoc = Doc<"nodes">;
type EdgeDoc = Doc<"edges">;

/**
 * Convert Convex node documents to React Flow nodes
 */
export function buildNodes(nodeDocs: NodeDoc[]): ConvexNode[] {
  return nodeDocs.map((doc) => ({
    id: doc._id,
    type: doc.type as ConvexNodeType,
    position: doc.position,
    data: {
      label: doc.name,
      type: doc.type as ConvexNodeType,
      filePath: doc.filePath,
      lineNumber: doc.lineNumber,
      args: doc.args,
      returns: doc.returns,
      description: doc.description,
      dbOperations: doc.dbOperations,
    },
  }));
}

/**
 * Convert Convex edge documents to React Flow edges
 */
export function buildEdges(edgeDocs: EdgeDoc[]): ConvexEdge[] {
  return edgeDocs.map((doc) => {
    const edgeType = doc.type as ConvexEdgeType;
    const style = EDGE_STYLES[edgeType];

    return {
      id: doc._id,
      source: doc.sourceNodeId,
      target: doc.targetNodeId,
      type: "smoothstep",
      animated: style.animated,
      style: {
        stroke: style.stroke,
        strokeDasharray: style.strokeDasharray,
        strokeWidth: 2,
      },
      label: doc.label,
      labelStyle: {
        fontSize: 10,
        fontWeight: 500,
      },
      data: {
        type: edgeType,
        label: doc.label,
      },
    };
  });
}

/**
 * Build the complete graph from Convex documents
 */
export function buildGraph(
  nodeDocs: NodeDoc[],
  edgeDocs: EdgeDoc[],
  applyLayout = true
): { nodes: ConvexNode[]; edges: ConvexEdge[] } {
  let nodes = buildNodes(nodeDocs);
  const edges = buildEdges(edgeDocs);

  if (applyLayout) {
    nodes = autoLayout(nodes, edges);
  }

  return { nodes, edges };
}

/**
 * Calculate positions for new nodes using dagre layout
 * Returns a map of node IDs to positions
 */
export function calculateNodePositions(
  functions: Array<{
    name: string;
    filePath: string;
    lineNumber: number;
    type: string;
  }>,
  calls: Array<{
    from: string;
    to: string;
    filePath: string;
  }>
): Map<string, { x: number; y: number }> {
  // Create temporary nodes
  const tempNodes: ConvexNode[] = functions.map((fn, index) => ({
    id: `temp-${index}`,
    type: fn.type as ConvexNodeType,
    position: { x: 0, y: 0 },
    data: {
      label: fn.name,
      type: fn.type as ConvexNodeType,
      filePath: fn.filePath,
      lineNumber: fn.lineNumber,
    },
  }));

  // Create a map from function identifier to temp node id
  const funcToNodeId = new Map<string, string>();
  functions.forEach((fn, index) => {
    const key = `${fn.filePath}:${fn.name}`;
    funcToNodeId.set(key, `temp-${index}`);

    // Also map by module:function format
    const moduleName = fn.filePath
      .replace("convex/", "")
      .replace(".ts", "")
      .replace(".tsx", "");
    funcToNodeId.set(`${moduleName}:${fn.name}`, `temp-${index}`);
  });

  // Create temporary edges
  const tempEdges: ConvexEdge[] = [];
  for (const call of calls) {
    const sourceKey = `${call.filePath}:${call.from}`;
    const sourceNodeId = funcToNodeId.get(sourceKey);

    // Parse target reference
    const targetMatch = call.to.match(/^(?:api|internal)\.(\w+)\.(\w+)$/);
    if (targetMatch && sourceNodeId) {
      const [, module, funcName] = targetMatch;
      const targetKey = `${module}:${funcName}`;
      const targetNodeId = funcToNodeId.get(targetKey);

      if (targetNodeId) {
        tempEdges.push({
          id: `edge-${tempEdges.length}`,
          source: sourceNodeId,
          target: targetNodeId,
          data: { type: "calls" },
        });
      }
    }
  }

  // Apply layout
  const positionedNodes = autoLayout(tempNodes, tempEdges);

  // Create position map
  const positions = new Map<string, { x: number; y: number }>();
  functions.forEach((fn, index) => {
    const key = `${fn.filePath}:${fn.name}`;
    const node = positionedNodes.find((n) => n.id === `temp-${index}`);
    if (node) {
      positions.set(key, node.position);
    }
  });

  return positions;
}

/**
 * Get statistics about the graph
 */
export function getGraphStats(nodes: ConvexNode[], edges: ConvexEdge[]) {
  const byType: Record<string, number> = {};
  const byFile: Record<string, number> = {};

  for (const node of nodes) {
    byType[node.data.type] = (byType[node.data.type] || 0) + 1;
    byFile[node.data.filePath] = (byFile[node.data.filePath] || 0) + 1;
  }

  const edgesByType: Record<string, number> = {};
  for (const edge of edges) {
    const type = edge.data?.type || "unknown";
    edgesByType[type] = (edgesByType[type] || 0) + 1;
  }

  return {
    totalNodes: nodes.length,
    totalEdges: edges.length,
    nodesByType: byType,
    nodesByFile: byFile,
    edgesByType,
  };
}

// Type for group nodes
export type GroupNode = Node<GroupNodeData, "group">;

/**
 * Build a grouped view where files are collapsed into single nodes
 */
export function buildGroupedGraph(
  nodeDocs: NodeDoc[],
  edgeDocs: EdgeDoc[],
  summaryMap?: Map<string, string>
): { nodes: (ConvexNode | GroupNode)[]; edges: ConvexEdge[] } {
  // Build the regular nodes first
  const allNodes = buildNodes(nodeDocs);

  // Group nodes by file
  const grouped = groupNodesByFile(allNodes);

  // Create group nodes
  const groupNodes: GroupNode[] = [];
  const nodeIdToGroupId = new Map<string, string>();

  let xOffset = 0;
  for (const [filePath, nodes] of grouped) {
    const groupId = `group-${filePath}`;

    // Count function types in this group
    const typeCounts: Record<ConvexNodeType, number> = {
      query: 0,
      mutation: 0,
      action: 0,
      internalQuery: 0,
      internalMutation: 0,
      internalAction: 0,
      httpAction: 0,
      helper: 0,
      component: 0,
    };

    // Aggregate DB operations
    let reads = 0, writes = 0, deletes = 0;
    const tablesSet = new Set<string>();

    for (const node of nodes) {
      typeCounts[node.data.type]++;
      nodeIdToGroupId.set(node.id, groupId);

      if (node.data.dbOperations) {
        for (const op of node.data.dbOperations) {
          if (op.operation === "query" || op.operation === "get") reads++;
          else if (op.operation === "insert" || op.operation === "patch" || op.operation === "replace") writes++;
          else if (op.operation === "delete") deletes++;
          if (op.table) tablesSet.add(op.table);
        }
      }
    }

    const dbOperationsSummary = (reads > 0 || writes > 0 || deletes > 0)
      ? { reads, writes, deletes, tables: Array.from(tablesSet) }
      : undefined;

    groupNodes.push({
      id: groupId,
      type: "group",
      position: { x: xOffset, y: 0 },
      data: {
        label: getFileName(filePath),
        filePath,
        functionCount: nodes.length,
        nodeIds: nodes.map((n) => n.id),
        typeCounts,
        dbOperationsSummary,
        llmSummary: summaryMap?.get(filePath),
      },
    });

    xOffset += 320; // Space between group nodes
  }

  // Build edges between groups (aggregate edges)
  const groupEdges: ConvexEdge[] = [];
  const seenEdges = new Set<string>();

  for (const edgeDoc of edgeDocs) {
    const sourceGroupId = nodeIdToGroupId.get(edgeDoc.sourceNodeId);
    const targetGroupId = nodeIdToGroupId.get(edgeDoc.targetNodeId);

    // Only add edge if connecting different groups
    if (sourceGroupId && targetGroupId && sourceGroupId !== targetGroupId) {
      const edgeKey = `${sourceGroupId}-${targetGroupId}`;

      if (!seenEdges.has(edgeKey)) {
        seenEdges.add(edgeKey);

        // Count how many edges exist between these groups
        const count = edgeDocs.filter((e) => {
          const sGroup = nodeIdToGroupId.get(e.sourceNodeId);
          const tGroup = nodeIdToGroupId.get(e.targetNodeId);
          return sGroup === sourceGroupId && tGroup === targetGroupId;
        }).length;

        groupEdges.push({
          id: `group-edge-${groupEdges.length}`,
          source: sourceGroupId,
          target: targetGroupId,
          type: "smoothstep",
          animated: false,
          style: {
            stroke: "#6b7280",
            strokeWidth: Math.min(2 + count, 6), // Thicker for more connections
          },
          label: count > 1 ? `${count}` : undefined,
          labelStyle: {
            fontSize: 10,
            fontWeight: 600,
          },
          data: {
            type: "calls" as ConvexEdgeType,
            label: count > 1 ? `${count} calls` : undefined,
          },
        });
      }
    }
  }

  // Apply layout to group nodes
  const layoutedGroupNodes = autoLayout(
    groupNodes as unknown as ConvexNode[],
    groupEdges
  ) as unknown as GroupNode[];

  return { nodes: layoutedGroupNodes, edges: groupEdges };
}

/**
 * Build a partially expanded view where some groups are expanded
 */
export function buildPartiallyExpandedGraph(
  nodeDocs: NodeDoc[],
  edgeDocs: EdgeDoc[],
  expandedGroups: Set<string>,
  summaryMap?: Map<string, string>
): { nodes: (ConvexNode | GroupNode)[]; edges: ConvexEdge[] } {
  // Build the regular nodes
  const allNodes = buildNodes(nodeDocs);
  const allEdges = buildEdges(edgeDocs);

  // Group nodes by file
  const grouped = groupNodesByFile(allNodes);

  const resultNodes: (ConvexNode | GroupNode)[] = [];
  const nodeIdToGroupId = new Map<string, string>();
  const visibleNodeIds = new Set<string>();

  let xOffset = 0;
  let yOffset = 0;

  for (const [filePath, nodes] of grouped) {
    const groupId = `group-${filePath}`;

    if (expandedGroups.has(groupId)) {
      // This group is expanded - show individual nodes
      for (const node of nodes) {
        // Offset nodes within this expanded group
        resultNodes.push({
          ...node,
          position: {
            x: node.position.x + xOffset,
            y: node.position.y + yOffset,
          },
        });
        visibleNodeIds.add(node.id);
      }

      // Adjust offset for next group
      const maxX = Math.max(...nodes.map((n) => n.position.x));
      xOffset += maxX + 400;
    } else {
      // This group is collapsed - show group node
      const typeCounts: Record<ConvexNodeType, number> = {
        query: 0,
        mutation: 0,
        action: 0,
        internalQuery: 0,
        internalMutation: 0,
        internalAction: 0,
        httpAction: 0,
        helper: 0,
        component: 0,
      };

      let reads = 0, writes = 0, deletes = 0;
      const tablesSet = new Set<string>();

      for (const node of nodes) {
        typeCounts[node.data.type]++;
        nodeIdToGroupId.set(node.id, groupId);

        if (node.data.dbOperations) {
          for (const op of node.data.dbOperations) {
            if (op.operation === "query" || op.operation === "get") reads++;
            else if (op.operation === "insert" || op.operation === "patch" || op.operation === "replace") writes++;
            else if (op.operation === "delete") deletes++;
            if (op.table) tablesSet.add(op.table);
          }
        }
      }

      const dbOperationsSummary = (reads > 0 || writes > 0 || deletes > 0)
        ? { reads, writes, deletes, tables: Array.from(tablesSet) }
        : undefined;

      resultNodes.push({
        id: groupId,
        type: "group",
        position: { x: xOffset, y: yOffset },
        data: {
          label: getFileName(filePath),
          filePath,
          functionCount: nodes.length,
          nodeIds: nodes.map((n) => n.id),
          typeCounts,
          dbOperationsSummary,
          llmSummary: summaryMap?.get(filePath),
        },
      });

      xOffset += 320;
    }
  }

  // Build edges, remapping collapsed node IDs to group IDs
  const resultEdges: ConvexEdge[] = [];
  const seenGroupEdges = new Set<string>();

  for (const edge of allEdges) {
    const sourceVisible = visibleNodeIds.has(edge.source);
    const targetVisible = visibleNodeIds.has(edge.target);

    if (sourceVisible && targetVisible) {
      // Both endpoints visible - keep original edge
      resultEdges.push(edge);
    } else {
      // At least one endpoint is in a collapsed group
      const sourceId = sourceVisible
        ? edge.source
        : nodeIdToGroupId.get(edge.source);
      const targetId = targetVisible
        ? edge.target
        : nodeIdToGroupId.get(edge.target);

      if (sourceId && targetId && sourceId !== targetId) {
        const edgeKey = `${sourceId}-${targetId}`;

        if (!seenGroupEdges.has(edgeKey)) {
          seenGroupEdges.add(edgeKey);
          resultEdges.push({
            ...edge,
            id: `mixed-edge-${resultEdges.length}`,
            source: sourceId,
            target: targetId,
          });
        }
      }
    }
  }

  return { nodes: resultNodes, edges: resultEdges };
}

/**
 * Get the list of file groups from node documents
 */
export function getFileGroups(nodeDocs: NodeDoc[]): Array<{ id: string; label: string; filePath: string; count: number }> {
  const counts = new Map<string, number>();

  for (const doc of nodeDocs) {
    counts.set(doc.filePath, (counts.get(doc.filePath) || 0) + 1);
  }

  return Array.from(counts.entries()).map(([filePath, count]) => ({
    id: `group-${filePath}`,
    label: getFileName(filePath),
    filePath,
    count,
  }));
}

/**
 * Build a workflow-focused graph highlighting scheduled function chains.
 * Workflow nodes/edges are fully visible; non-workflow elements are dimmed.
 */
export function buildWorkflowGraph(
  nodeDocs: NodeDoc[],
  edgeDocs: EdgeDoc[],
  workflows: Workflow[],
  selectedWorkflowId?: string
): { nodes: ConvexNode[]; edges: ConvexEdge[] } {
  const allNodes = buildNodes(nodeDocs);
  const allEdges = buildEdges(edgeDocs);

  // Collect all workflow node/edge IDs
  const workflowNodeIds = new Set<string>();
  const workflowEdgeIds = new Set<string>();

  const activeWorkflows = selectedWorkflowId
    ? workflows.filter((w) => w.id === selectedWorkflowId)
    : workflows;

  for (const wf of activeWorkflows) {
    for (const nid of wf.nodeIds) workflowNodeIds.add(nid);
    for (const eid of wf.edgeIds) workflowEdgeIds.add(eid);
  }

  // Apply LR layout to workflow nodes
  const workflowNodes = allNodes.filter((n) => workflowNodeIds.has(n.id));
  const workflowEdges = allEdges.filter((e) => workflowEdgeIds.has(e.id));

  const layoutedWorkflowNodes = applyDagreLayout(workflowNodes, workflowEdges, {
    direction: "LR",
    nodeWidth: 220,
    nodeHeight: 80,
    nodeSpacing: 80,
    rankSpacing: 150,
  });

  // Map positioned workflow nodes
  const positionedMap = new Map<string, ConvexNode>();
  for (const n of layoutedWorkflowNodes) {
    positionedMap.set(n.id, n);
  }

  // Build final nodes: workflow nodes are positioned, others are dimmed
  const nonWorkflowNodes = allNodes.filter((n) => !workflowNodeIds.has(n.id));
  const dimmedNonWorkflow = nonWorkflowNodes.map((n, i) => ({
    ...n,
    position: { x: i * 250, y: 400 },
    style: { opacity: 0.2 },
  }));

  const styledWorkflowNodes = layoutedWorkflowNodes.map((n) => ({
    ...n,
    style: { opacity: 1 },
  }));

  // Style edges
  const styledEdges = allEdges.map((e) => {
    if (workflowEdgeIds.has(e.id)) {
      return {
        ...e,
        style: {
          ...e.style,
          stroke: "#8b5cf6",
          strokeWidth: 3,
        },
        animated: true,
      };
    }
    return {
      ...e,
      style: { ...e.style, opacity: 0.2 },
    };
  });

  return {
    nodes: [...styledWorkflowNodes, ...dimmedNonWorkflow],
    edges: styledEdges,
  };
}
