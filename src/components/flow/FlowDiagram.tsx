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
    <div className="relative h-full w-full">
      {/* Subtle bottom glow effect (aurora-inspired) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-violet-500/5 to-transparent" />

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
          style: {
            strokeWidth: 2,
            stroke: "rgba(139, 92, 246, 0.5)",
            strokeDasharray: "10 8",
          },
          animated: true,
        }}
        proOptions={{ hideAttribution: true }}
        className="!bg-transparent"
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1}
          className="!bg-transparent"
          color="rgba(139, 92, 246, 0.06)"
        />
        <MiniMap
          nodeColor={getNodeColor}
          maskColor="rgba(0, 0, 0, 0.4)"
          className="!bottom-4 !right-4 !h-32 !w-48 rounded-lg border border-violet-500/20 !bg-zinc-900/90 shadow-lg shadow-violet-500/10 backdrop-blur-sm"
          pannable
          zoomable
        />
        <div className="absolute bottom-4 left-4 z-10 flex flex-col gap-2">
          <FlowLegend />
          <FlowControls />
        </div>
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
