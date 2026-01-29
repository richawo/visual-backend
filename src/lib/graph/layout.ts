import dagre from "dagre";
import type { Node, Edge } from "@xyflow/react";

interface LayoutOptions {
  direction?: "TB" | "BT" | "LR" | "RL"; // Top-Bottom, Bottom-Top, Left-Right, Right-Left
  nodeWidth?: number;
  nodeHeight?: number;
  nodeSpacing?: number;
  rankSpacing?: number;
}

const DEFAULT_OPTIONS: Required<LayoutOptions> = {
  direction: "TB",
  nodeWidth: 200,
  nodeHeight: 80,
  nodeSpacing: 50,
  rankSpacing: 100,
};

// Minimum data shape required for layout (filePath needed for grouped layout)
type LayoutableData = { filePath: string } & Record<string, unknown>;
type LayoutableNode = Node<LayoutableData>;

/**
 * Apply Dagre layout algorithm to position nodes in a hierarchical graph
 */
export function applyDagreLayout<T extends LayoutableNode>(
  nodes: T[],
  edges: Edge[],
  options: LayoutOptions = {}
): T[] {
  const opts = { ...DEFAULT_OPTIONS, ...options };

  // Create a new directed graph
  const g = new dagre.graphlib.Graph();

  // Set graph options
  g.setGraph({
    rankdir: opts.direction,
    nodesep: opts.nodeSpacing,
    ranksep: opts.rankSpacing,
    marginx: 50,
    marginy: 50,
  });

  // Default to assigning a new object as a label for each new edge
  g.setDefaultEdgeLabel(() => ({}));

  // Add nodes to the graph
  for (const node of nodes) {
    g.setNode(node.id, {
      width: opts.nodeWidth,
      height: opts.nodeHeight,
    });
  }

  // Add edges to the graph
  for (const edge of edges) {
    g.setEdge(edge.source, edge.target);
  }

  // Run the layout algorithm
  dagre.layout(g);

  // Apply the calculated positions to nodes
  return nodes.map((node) => {
    const nodeWithPosition = g.node(node.id);

    if (nodeWithPosition) {
      return {
        ...node,
        position: {
          // Dagre gives center position, React Flow uses top-left
          x: nodeWithPosition.x - opts.nodeWidth / 2,
          y: nodeWithPosition.y - opts.nodeHeight / 2,
        },
      };
    }

    return node;
  });
}

/**
 * Apply layout with grouping by file
 * Nodes in the same file are placed closer together
 */
export function applyGroupedLayout<T extends LayoutableNode>(
  nodes: T[],
  edges: Edge[],
  options: LayoutOptions = {}
): T[] {
  const opts = { ...DEFAULT_OPTIONS, ...options };

  // Group nodes by file
  const nodesByFile = new Map<string, T[]>();
  for (const node of nodes) {
    const filePath = node.data.filePath;
    if (!nodesByFile.has(filePath)) {
      nodesByFile.set(filePath, []);
    }
    nodesByFile.get(filePath)!.push(node);
  }

  // Create a graph for file-level layout
  const fileGraph = new dagre.graphlib.Graph();
  fileGraph.setGraph({
    rankdir: opts.direction,
    nodesep: opts.nodeSpacing * 2,
    ranksep: opts.rankSpacing * 1.5,
    marginx: 50,
    marginy: 50,
  });
  fileGraph.setDefaultEdgeLabel(() => ({}));

  // Calculate file group sizes
  const fileGroupSizes = new Map<string, { width: number; height: number }>();
  for (const [filePath, fileNodes] of nodesByFile) {
    const cols = Math.ceil(Math.sqrt(fileNodes.length));
    const rows = Math.ceil(fileNodes.length / cols);
    fileGroupSizes.set(filePath, {
      width: cols * (opts.nodeWidth + opts.nodeSpacing) + opts.nodeSpacing,
      height: rows * (opts.nodeHeight + opts.nodeSpacing) + opts.nodeSpacing,
    });
  }

  // Add file groups as nodes
  for (const [filePath, size] of fileGroupSizes) {
    fileGraph.setNode(filePath, size);
  }

  // Add edges between files based on function calls
  const fileEdges = new Set<string>();
  for (const edge of edges) {
    const sourceNode = nodes.find((n) => n.id === edge.source);
    const targetNode = nodes.find((n) => n.id === edge.target);
    if (sourceNode && targetNode) {
      const sourceFile = sourceNode.data.filePath;
      const targetFile = targetNode.data.filePath;
      if (sourceFile !== targetFile) {
        const edgeKey = `${sourceFile}:${targetFile}`;
        if (!fileEdges.has(edgeKey)) {
          fileEdges.add(edgeKey);
          fileGraph.setEdge(sourceFile, targetFile);
        }
      }
    }
  }

  // Run layout on file groups
  dagre.layout(fileGraph);

  // Position nodes within their file groups
  const positionedNodes: T[] = [];

  for (const [filePath, fileNodes] of nodesByFile) {
    const groupPos = fileGraph.node(filePath);
    const groupSize = fileGroupSizes.get(filePath)!;

    // Calculate top-left corner of the group
    const groupX = groupPos.x - groupSize.width / 2;
    const groupY = groupPos.y - groupSize.height / 2;

    // Position nodes within the group in a grid
    const cols = Math.ceil(Math.sqrt(fileNodes.length));

    fileNodes.forEach((node, index) => {
      const col = index % cols;
      const row = Math.floor(index / cols);

      positionedNodes.push({
        ...node,
        position: {
          x: groupX + opts.nodeSpacing + col * (opts.nodeWidth + opts.nodeSpacing),
          y: groupY + opts.nodeSpacing + row * (opts.nodeHeight + opts.nodeSpacing),
        },
      });
    });
  }

  return positionedNodes;
}

/**
 * Simple grid layout when no hierarchy exists
 */
export function applyGridLayout<T extends LayoutableNode>(
  nodes: T[],
  options: LayoutOptions = {}
): T[] {
  const opts = { ...DEFAULT_OPTIONS, ...options };

  const cols = Math.ceil(Math.sqrt(nodes.length));

  return nodes.map((node, index) => ({
    ...node,
    position: {
      x: (index % cols) * (opts.nodeWidth + opts.nodeSpacing) + 50,
      y: Math.floor(index / cols) * (opts.nodeHeight + opts.nodeSpacing) + 50,
    },
  }));
}

/**
 * Auto-select the best layout based on graph characteristics
 */
export function autoLayout<T extends LayoutableNode>(
  nodes: T[],
  edges: Edge[],
  options: LayoutOptions = {}
): T[] {
  // If no edges, use grid layout
  if (edges.length === 0) {
    return applyGridLayout(nodes, options);
  }

  // If we have edges, use dagre layout
  // Try grouped layout if we have multiple files
  const uniqueFiles = new Set(nodes.map((n) => n.data.filePath));
  if (uniqueFiles.size > 1) {
    return applyGroupedLayout(nodes, edges, options);
  }

  return applyDagreLayout(nodes, edges, options);
}
