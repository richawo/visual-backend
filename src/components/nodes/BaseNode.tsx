"use client";

import { Handle, Position } from "@xyflow/react";
import type { ConvexNodeData, ConvexNodeType } from "@/lib/graph/types";

interface BaseNodeProps {
  data: ConvexNodeData;
  selected?: boolean;
}

// Color configurations for each node type with premium glassmorphic styling
const nodeStyles: Record<
  ConvexNodeType,
  {
    bg: string;
    border: string;
    text: string;
    badge: string;
    badgeText: string;
    icon: string;
    selectedGlow: string;
    hoverGlow: string;
  }
> = {
  query: {
    bg: "bg-blue-950/60 backdrop-blur-sm",
    border: "border-blue-500/40",
    text: "text-blue-100",
    badge: "bg-blue-500",
    badgeText: "text-white",
    icon: "Q",
    selectedGlow: "shadow-lg shadow-blue-500/25",
    hoverGlow: "hover:shadow-md hover:shadow-blue-500/20",
  },
  mutation: {
    bg: "bg-orange-950/60 backdrop-blur-sm",
    border: "border-orange-500/40",
    text: "text-orange-100",
    badge: "bg-orange-500",
    badgeText: "text-white",
    icon: "M",
    selectedGlow: "shadow-lg shadow-orange-500/25",
    hoverGlow: "hover:shadow-md hover:shadow-orange-500/20",
  },
  action: {
    bg: "bg-purple-950/60 backdrop-blur-sm",
    border: "border-purple-500/40",
    text: "text-purple-100",
    badge: "bg-purple-500",
    badgeText: "text-white",
    icon: "A",
    selectedGlow: "shadow-lg shadow-purple-500/25",
    hoverGlow: "hover:shadow-md hover:shadow-purple-500/20",
  },
  internalQuery: {
    bg: "bg-blue-950/40 backdrop-blur-sm",
    border: "border-blue-500/30 border-dashed",
    text: "text-blue-200",
    badge: "bg-blue-400",
    badgeText: "text-white",
    icon: "iQ",
    selectedGlow: "shadow-lg shadow-blue-500/20",
    hoverGlow: "hover:shadow-md hover:shadow-blue-500/15",
  },
  internalMutation: {
    bg: "bg-orange-950/40 backdrop-blur-sm",
    border: "border-orange-500/30 border-dashed",
    text: "text-orange-200",
    badge: "bg-orange-400",
    badgeText: "text-white",
    icon: "iM",
    selectedGlow: "shadow-lg shadow-orange-500/20",
    hoverGlow: "hover:shadow-md hover:shadow-orange-500/15",
  },
  internalAction: {
    bg: "bg-purple-950/40 backdrop-blur-sm",
    border: "border-purple-500/30 border-dashed",
    text: "text-purple-200",
    badge: "bg-purple-400",
    badgeText: "text-white",
    icon: "iA",
    selectedGlow: "shadow-lg shadow-purple-500/20",
    hoverGlow: "hover:shadow-md hover:shadow-purple-500/15",
  },
  httpAction: {
    bg: "bg-green-950/60 backdrop-blur-sm",
    border: "border-green-500/40",
    text: "text-green-100",
    badge: "bg-green-500",
    badgeText: "text-white",
    icon: "H",
    selectedGlow: "shadow-lg shadow-green-500/25",
    hoverGlow: "hover:shadow-md hover:shadow-green-500/20",
  },
  helper: {
    bg: "bg-zinc-900/60 backdrop-blur-sm",
    border: "border-zinc-500/40",
    text: "text-zinc-300",
    badge: "bg-zinc-500",
    badgeText: "text-white",
    icon: "fn",
    selectedGlow: "shadow-lg shadow-zinc-500/25",
    hoverGlow: "hover:shadow-md hover:shadow-zinc-500/20",
  },
  component: {
    bg: "bg-cyan-950/60 backdrop-blur-sm",
    border: "border-cyan-500/40",
    text: "text-cyan-100",
    badge: "bg-cyan-500",
    badgeText: "text-white",
    icon: "UI",
    selectedGlow: "shadow-lg shadow-cyan-500/25",
    hoverGlow: "hover:shadow-md hover:shadow-cyan-500/20",
  },
};

export function BaseNode({ data, selected }: BaseNodeProps) {
  const style = nodeStyles[data.type] || nodeStyles.helper;

  // Get file name from path
  const fileName = data.filePath.split("/").pop()?.replace(".ts", "") || "";

  return (
    <div
      className={`
        min-w-[180px] max-w-[220px] rounded-lg border-2 transition-all duration-200
        ${style.bg} ${style.border} ${style.hoverGlow}
        hover:scale-[1.01]
        ${selected ? `ring-2 ring-violet-500 ring-offset-2 ring-offset-zinc-950 ${style.selectedGlow} animate-pulse-subtle` : ""}
      `}
    >
      {/* Target handle (top) */}
      <Handle
        type="target"
        position={Position.Top}
        className="!h-3 !w-3 !border-2 !border-zinc-800 !bg-zinc-400"
      />

      {/* Header with type badge */}
      <div className="flex items-center gap-2 border-b border-inherit px-3 py-2">
        <span
          className={`flex h-6 w-6 items-center justify-center rounded text-xs font-bold ${style.badge} ${style.badgeText}`}
        >
          {style.icon}
        </span>
        <span className={`truncate font-mono text-sm font-semibold ${style.text}`}>
          {data.label}
        </span>
      </div>

      {/* Body with file info */}
      <div className="px-3 py-2">
        <p className="truncate text-xs text-zinc-400">
          {fileName}:{data.lineNumber}
        </p>
        {data.description && (
          <p className="mt-1 truncate text-xs text-zinc-300">
            {data.description}
          </p>
        )}
      </div>

      {/* Source handle (bottom) */}
      <Handle
        type="source"
        position={Position.Bottom}
        className="!h-3 !w-3 !border-2 !border-zinc-800 !bg-zinc-400"
      />
    </div>
  );
}

export default BaseNode;
