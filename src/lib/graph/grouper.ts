import type { ConvexNode, NodeGroup } from "./types";

/**
 * Group nodes by their file path
 */
export function groupNodesByFile(nodes: ConvexNode[]): Map<string, ConvexNode[]> {
  const groups = new Map<string, ConvexNode[]>();

  for (const node of nodes) {
    const filePath = node.data.filePath;
    if (!groups.has(filePath)) {
      groups.set(filePath, []);
    }
    groups.get(filePath)!.push(node);
  }

  return groups;
}

/**
 * Group nodes by their type (query, mutation, action, etc.)
 */
export function groupNodesByType(nodes: ConvexNode[]): Map<string, ConvexNode[]> {
  const groups = new Map<string, ConvexNode[]>();

  for (const node of nodes) {
    const type = node.data.type;
    if (!groups.has(type)) {
      groups.set(type, []);
    }
    groups.get(type)!.push(node);
  }

  return groups;
}

/**
 * Create visual group boundaries for React Flow
 */
export function createGroupBoundaries(
  nodes: ConvexNode[],
  groupBy: "file" | "type" = "file",
  padding = 40
): NodeGroup[] {
  const groups = groupBy === "file" ? groupNodesByFile(nodes) : groupNodesByType(nodes);
  const result: NodeGroup[] = [];

  for (const [key, groupNodes] of groups) {
    if (groupNodes.length === 0) continue;

    // Calculate bounding box
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (const node of groupNodes) {
      minX = Math.min(minX, node.position.x);
      minY = Math.min(minY, node.position.y);
      // Assume node dimensions
      maxX = Math.max(maxX, node.position.x + 200);
      maxY = Math.max(maxY, node.position.y + 80);
    }

    // Add padding
    minX -= padding;
    minY -= padding;
    maxX += padding;
    maxY += padding;

    // Create label
    let label: string;
    if (groupBy === "file") {
      // Convert "convex/users.ts" to "users"
      label = key
        .replace("convex/", "")
        .replace(".ts", "")
        .replace(".tsx", "");
    } else {
      label = key;
    }

    result.push({
      id: `group-${key}`,
      label,
      filePath: groupBy === "file" ? key : "",
      nodeIds: groupNodes.map((n) => n.id),
      position: { x: minX, y: minY },
      width: maxX - minX,
      height: maxY - minY,
    });
  }

  return result;
}

/**
 * Get a human-readable file name from a path
 */
export function getFileName(filePath: string): string {
  return filePath
    .split("/")
    .pop()
    ?.replace(".ts", "")
    .replace(".tsx", "") || filePath;
}

/**
 * Sort groups by their dependency order
 * Groups that are called by others come first
 */
export function sortGroupsByDependency(
  groups: NodeGroup[],
  nodes: ConvexNode[],
  edges: { source: string; target: string }[]
): NodeGroup[] {
  // Count incoming edges for each group
  const incomingCount = new Map<string, number>();
  for (const group of groups) {
    incomingCount.set(group.id, 0);
  }

  // Build a map of node ID to group ID
  const nodeToGroup = new Map<string, string>();
  for (const group of groups) {
    for (const nodeId of group.nodeIds) {
      nodeToGroup.set(nodeId, group.id);
    }
  }

  // Count cross-group edges
  for (const edge of edges) {
    const sourceGroup = nodeToGroup.get(edge.source);
    const targetGroup = nodeToGroup.get(edge.target);
    if (sourceGroup && targetGroup && sourceGroup !== targetGroup) {
      incomingCount.set(targetGroup, (incomingCount.get(targetGroup) || 0) + 1);
    }
  }

  // Sort by incoming count (ascending - fewer incoming edges first)
  return [...groups].sort((a, b) => {
    const aCount = incomingCount.get(a.id) || 0;
    const bCount = incomingCount.get(b.id) || 0;
    return aCount - bCount;
  });
}
