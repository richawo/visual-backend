"use client";

import { useMemo } from "react";
import type { Node } from "@xyflow/react";
import type { ConvexNodeData, ConvexNodeType } from "@/lib/graph/types";
import { NodeDetails } from "@/components/nodes/NodeDetails";
import type { Id } from "../../../convex/_generated/dataModel";

interface FunctionsSidebarProps {
  nodes: Node[];
  selectedNodeId: string | null;
  onFunctionClick: (nodeId: string) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  showDetails: boolean;
  onCloseDetails: () => void;
  projectId: Id<"projects">;
  onNavigateToNode: (nodeId: string) => void;
  hasBreadcrumbs?: boolean;
}

// Type badge configurations
const typeConfig: Record<ConvexNodeType, { icon: string; color: string; bg: string }> = {
  query: { icon: "Q", color: "text-blue-300", bg: "bg-blue-500/20" },
  mutation: { icon: "M", color: "text-orange-300", bg: "bg-orange-500/20" },
  action: { icon: "A", color: "text-purple-300", bg: "bg-purple-500/20" },
  internalQuery: { icon: "iQ", color: "text-blue-400", bg: "bg-blue-500/15" },
  internalMutation: { icon: "iM", color: "text-orange-400", bg: "bg-orange-500/15" },
  internalAction: { icon: "iA", color: "text-purple-400", bg: "bg-purple-500/15" },
  httpAction: { icon: "H", color: "text-green-300", bg: "bg-green-500/20" },
  helper: { icon: "fn", color: "text-zinc-400", bg: "bg-zinc-500/20" },
  component: { icon: "UI", color: "text-cyan-300", bg: "bg-cyan-500/20" },
};

export function FunctionsSidebar({
  nodes,
  selectedNodeId,
  onFunctionClick,
  isCollapsed,
  onToggleCollapse,
  showDetails,
  onCloseDetails,
  projectId,
  onNavigateToNode,
  hasBreadcrumbs,
}: FunctionsSidebarProps) {
  // Filter out group nodes and sort by type then name
  const functionNodes = useMemo(() => {
    return nodes
      .filter((node) => !node.id.startsWith("group-") && node.type !== "group")
      .sort((a, b) => {
        const dataA = a.data as ConvexNodeData;
        const dataB = b.data as ConvexNodeData;
        // Sort by type priority, then by name
        const typePriority: Record<string, number> = {
          query: 1,
          mutation: 2,
          action: 3,
          internalQuery: 4,
          internalMutation: 5,
          internalAction: 6,
          httpAction: 7,
          component: 8,
          helper: 9,
        };
        const priorityDiff =
          (typePriority[dataA.type] || 99) - (typePriority[dataB.type] || 99);
        if (priorityDiff !== 0) return priorityDiff;
        return dataA.label.localeCompare(dataB.label);
      });
  }, [nodes]);

  const topClass = hasBreadcrumbs ? "top-14" : "top-4";

  // If collapsed, show only toggle button
  if (isCollapsed) {
    return (
      <div className={`absolute right-4 ${topClass} z-20 flex flex-col items-center gap-3 rounded-xl bg-zinc-950/80 backdrop-blur-md border border-white/10 shadow-2xl shadow-black/50 py-3 px-1.5 transition-all duration-200`}>
        <button
          onClick={onToggleCollapse}
          className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-violet-500/20 hover:text-violet-300"
          title="Show functions sidebar"
        >
          <svg
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M11 19l-7-7 7-7m8 14l-7-7 7-7"
            />
          </svg>
        </button>
        <span className="text-xs font-medium text-zinc-500 [writing-mode:vertical-rl]">
          {functionNodes.length} functions
        </span>
      </div>
    );
  }

  return (
    <div className={`absolute right-4 ${topClass} bottom-4 w-72 flex flex-col rounded-xl bg-zinc-950/80 backdrop-blur-md border border-white/10 shadow-2xl shadow-black/50 z-20 overflow-hidden transition-all duration-200`}>
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/5 px-4 py-3">
        {showDetails ? (
          <button
            onClick={onCloseDetails}
            className="flex items-center gap-2 text-sm text-zinc-400 transition-colors hover:text-violet-300"
          >
            <svg
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 19l-7-7 7-7"
              />
            </svg>
            Back to list
          </button>
        ) : (
          <h3 className="text-sm font-medium text-zinc-300">
            Functions
            <span className="ml-2 text-zinc-500">({functionNodes.length})</span>
          </h3>
        )}
        <button
          onClick={onToggleCollapse}
          className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-violet-500/20 hover:text-violet-300"
          title="Collapse sidebar"
        >
          <svg
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M13 5l7 7-7 7M5 5l7 7-7 7"
            />
          </svg>
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto scrollbar-hide">
        {showDetails && selectedNodeId ? (
          <NodeDetails
            nodeId={selectedNodeId as Id<"nodes">}
            projectId={projectId}
            onClose={onCloseDetails}
            onNavigateToNode={onNavigateToNode}
            embedded
          />
        ) : (
          <div className="py-2">
            {functionNodes.map((node) => {
              const data = node.data as ConvexNodeData;
              const config = typeConfig[data.type] || typeConfig.helper;
              const isSelected = node.id === selectedNodeId;

              return (
                <button
                  key={node.id}
                  onClick={() => onFunctionClick(node.id)}
                  className={`
                    w-full flex items-center gap-3 px-4 py-2.5 text-left transition-all duration-150
                    ${isSelected
                      ? "bg-violet-500/15 border-l-2 border-violet-500"
                      : "hover:bg-white/5 border-l-2 border-transparent"
                    }
                  `}
                >
                  <span
                    className={`
                      flex h-6 w-6 items-center justify-center rounded text-[10px] font-bold
                      ${config.bg} ${config.color}
                    `}
                  >
                    {config.icon}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className={`truncate font-mono text-sm ${isSelected ? "text-zinc-100" : "text-zinc-300"}`}>
                      {data.label}
                    </p>
                    <p className="truncate text-xs text-zinc-500">
                      {data.filePath.split("/").pop()}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default FunctionsSidebar;
