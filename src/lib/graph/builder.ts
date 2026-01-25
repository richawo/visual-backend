import type { Doc, Id } from "../../../convex/_generated/dataModel";
import type { ConvexNode, ConvexEdge, ConvexNodeType, ConvexEdgeType } from "./types";
import { EDGE_STYLES } from "./types";
import { autoLayout } from "./layout";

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
