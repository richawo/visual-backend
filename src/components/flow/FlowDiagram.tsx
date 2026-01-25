"use client";

import { useCallback, useEffect } from "react";
import {
  ReactFlow,
  Background,
  BackgroundVariant,
  MiniMap,
  useNodesState,
  useEdgesState,
  useReactFlow,
  ReactFlowProvider,
  type Node,
  type Edge,
  type NodeMouseHandler,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import { nodeTypes } from "@/components/nodes";
import { FlowControls } from "./FlowControls";
import { FlowLegend } from "./FlowLegend";

interface FlowDiagramProps {
  initialNodes: Node[];
  initialEdges: Edge[];
  onNodeClick?: (nodeId: string) => void;
  onNodeDoubleClick?: (nodeId: string, nodeType: string) => void;
  onNodePositionChange?: (nodeId: string, position: { x: number; y: number }) => void;
}

function FlowDiagramInner({
  initialNodes,
  initialEdges,
  onNodeClick,
  onNodeDoubleClick,
  onNodePositionChange,
}: FlowDiagramProps) {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const { fitView } = useReactFlow();

  // Update nodes when initialNodes change
  useEffect(() => {
    setNodes(initialNodes);
  }, [initialNodes, setNodes]);

  // Update edges when initialEdges change
  useEffect(() => {
    setEdges(initialEdges);
  }, [initialEdges, setEdges]);

  // Fit view on initial load
  useEffect(() => {
    const timer = setTimeout(() => {
      fitView({ padding: 0.2, duration: 300 });
    }, 100);
    return () => clearTimeout(timer);
  }, [fitView]);

  // Handle node click
  const handleNodeClick: NodeMouseHandler = useCallback(
    (_, node) => {
      onNodeClick?.(node.id);
    },
    [onNodeClick]
  );

  // Handle node double-click
  const handleNodeDoubleClick: NodeMouseHandler = useCallback(
    (_, node) => {
      onNodeDoubleClick?.(node.id, node.type || "");
    },
    [onNodeDoubleClick]
  );

  // Handle node drag end
  const handleNodeDragStop: NodeMouseHandler = useCallback(
    (_, node) => {
      if (node.position) {
        onNodePositionChange?.(node.id, node.position);
      }
    },
    [onNodePositionChange]
  );

  // MiniMap node color function
  const getNodeColor = (node: Node): string => {
    const type = node.type || "helper";
    const colors: Record<string, string> = {
      query: "#3b82f6",
      mutation: "#f97316",
      action: "#a855f7",
      internalQuery: "#60a5fa",
      internalMutation: "#fb923c",
      internalAction: "#c084fc",
      httpAction: "#22c55e",
      helper: "#71717a",
      component: "#06b6d4", // cyan-500 for UI components
    };
    return colors[type] || colors.helper;
  };

  return (
    <div className="h-full w-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={handleNodeClick}
        onNodeDoubleClick={handleNodeDoubleClick}
        onNodeDragStop={handleNodeDragStop}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.1}
        maxZoom={2}
        defaultEdgeOptions={{
          type: "smoothstep",
          style: { strokeWidth: 2 },
        }}
        proOptions={{ hideAttribution: true }}
        className="bg-zinc-50 dark:bg-zinc-950"
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1}
          className="bg-zinc-50 dark:bg-zinc-950"
          color="#d4d4d8"
        />
        <MiniMap
          nodeColor={getNodeColor}
          maskColor="rgba(0, 0, 0, 0.1)"
          className="!bottom-4 !right-4 !h-32 !w-48 rounded-lg border border-zinc-200 !bg-white shadow-lg dark:border-zinc-700 dark:!bg-zinc-800"
          pannable
          zoomable
        />
        <FlowControls />
        <FlowLegend />
      </ReactFlow>
    </div>
  );
}

// Wrapper with ReactFlowProvider
export function FlowDiagram(props: FlowDiagramProps) {
  return (
    <ReactFlowProvider>
      <FlowDiagramInner {...props} />
    </ReactFlowProvider>
  );
}
