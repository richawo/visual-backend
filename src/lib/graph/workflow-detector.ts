import type { Doc } from "../../../convex/_generated/dataModel";

type NodeDoc = Doc<"nodes">;
type EdgeDoc = Doc<"edges">;

export interface WorkflowStep {
  nodeId: string;
  name: string;
  type: string;
  order: number;
}

export interface Workflow {
  id: string;
  name: string;
  rootNodeId: string;
  steps: WorkflowStep[];
  nodeIds: string[];
  edgeIds: string[];
}

/**
 * Detect workflow chains from scheduler edges (ctx.scheduler.runAfter/runAt).
 * Finds roots (nodes with outgoing schedule edges but no incoming schedule edges)
 * and performs DFS to build workflow chains.
 */
export function detectWorkflows(
  nodeDocs: NodeDoc[],
  edgeDocs: EdgeDoc[]
): Workflow[] {
  // Filter to only "schedules" edges
  const scheduleEdges = edgeDocs.filter((e) => e.type === "schedules");

  if (scheduleEdges.length === 0) return [];

  // Build adjacency list from schedule edges
  const outgoing = new Map<string, Array<{ targetId: string; edgeId: string }>>();
  const incoming = new Set<string>();

  for (const edge of scheduleEdges) {
    const source = edge.sourceNodeId;
    const target = edge.targetNodeId;

    if (!outgoing.has(source)) outgoing.set(source, []);
    outgoing.get(source)!.push({ targetId: target, edgeId: edge._id });
    incoming.add(target);
  }

  // Node lookup
  const nodeMap = new Map<string, NodeDoc>();
  for (const node of nodeDocs) {
    nodeMap.set(node._id, node);
  }

  // Find roots: nodes that have outgoing schedule edges but no incoming schedule edges
  const roots: string[] = [];
  for (const source of outgoing.keys()) {
    if (!incoming.has(source)) {
      roots.push(source);
    }
  }

  // If all nodes are in cycles, pick nodes with outgoing edges
  if (roots.length === 0) {
    for (const source of outgoing.keys()) {
      roots.push(source);
      break;
    }
  }

  const workflows: Workflow[] = [];
  const visitedGlobal = new Set<string>();

  for (const rootId of roots) {
    if (visitedGlobal.has(rootId)) continue;

    const steps: WorkflowStep[] = [];
    const nodeIds: string[] = [];
    const edgeIds: string[] = [];
    const visited = new Set<string>();

    // DFS to build workflow chain
    function dfs(nodeId: string, order: number) {
      if (visited.has(nodeId)) return; // Prevent cycles
      visited.add(nodeId);
      visitedGlobal.add(nodeId);

      const node = nodeMap.get(nodeId);
      if (!node) return;

      steps.push({
        nodeId,
        name: node.name,
        type: node.type,
        order,
      });
      nodeIds.push(nodeId);

      const neighbors = outgoing.get(nodeId) || [];
      for (const { targetId, edgeId } of neighbors) {
        edgeIds.push(edgeId);
        if (!visited.has(targetId)) {
          dfs(targetId, order + 1);
        } else {
          // Target already visited — still track the node
          const targetNode = nodeMap.get(targetId);
          if (targetNode && !nodeIds.includes(targetId)) {
            nodeIds.push(targetId);
          }
        }
      }
    }

    dfs(rootId, 0);

    if (steps.length > 1) {
      const rootNode = nodeMap.get(rootId);
      workflows.push({
        id: `workflow-${workflows.length}`,
        name: rootNode ? `${rootNode.name} workflow` : `Workflow ${workflows.length + 1}`,
        rootNodeId: rootId,
        steps,
        nodeIds,
        edgeIds,
      });
    }
  }

  return workflows;
}
