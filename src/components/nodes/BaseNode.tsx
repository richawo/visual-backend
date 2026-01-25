"use client";

import { Handle, Position } from "@xyflow/react";
import type { ConvexNodeData, ConvexNodeType } from "@/lib/graph/types";

interface BaseNodeProps {
  data: ConvexNodeData;
  selected?: boolean;
}

// Color configurations for each node type
const nodeStyles: Record<
  ConvexNodeType,
  {
    bg: string;
    border: string;
    text: string;
    badge: string;
    badgeText: string;
    icon: string;
  }
> = {
  query: {
    bg: "bg-blue-50 dark:bg-blue-950/50",
    border: "border-blue-300 dark:border-blue-600",
    text: "text-blue-900 dark:text-blue-100",
    badge: "bg-blue-500",
    badgeText: "text-white",
    icon: "Q",
  },
  mutation: {
    bg: "bg-orange-50 dark:bg-orange-950/50",
    border: "border-orange-300 dark:border-orange-600",
    text: "text-orange-900 dark:text-orange-100",
    badge: "bg-orange-500",
    badgeText: "text-white",
    icon: "M",
  },
  action: {
    bg: "bg-purple-50 dark:bg-purple-950/50",
    border: "border-purple-300 dark:border-purple-600",
    text: "text-purple-900 dark:text-purple-100",
    badge: "bg-purple-500",
    badgeText: "text-white",
    icon: "A",
  },
  internalQuery: {
    bg: "bg-blue-50/50 dark:bg-blue-950/30",
    border: "border-blue-200 dark:border-blue-700 border-dashed",
    text: "text-blue-800 dark:text-blue-200",
    badge: "bg-blue-400",
    badgeText: "text-white",
    icon: "iQ",
  },
  internalMutation: {
    bg: "bg-orange-50/50 dark:bg-orange-950/30",
    border: "border-orange-200 dark:border-orange-700 border-dashed",
    text: "text-orange-800 dark:text-orange-200",
    badge: "bg-orange-400",
    badgeText: "text-white",
    icon: "iM",
  },
  internalAction: {
    bg: "bg-purple-50/50 dark:bg-purple-950/30",
    border: "border-purple-200 dark:border-purple-700 border-dashed",
    text: "text-purple-800 dark:text-purple-200",
    badge: "bg-purple-400",
    badgeText: "text-white",
    icon: "iA",
  },
  httpAction: {
    bg: "bg-green-50 dark:bg-green-950/50",
    border: "border-green-300 dark:border-green-600",
    text: "text-green-900 dark:text-green-100",
    badge: "bg-green-500",
    badgeText: "text-white",
    icon: "H",
  },
  helper: {
    bg: "bg-zinc-50 dark:bg-zinc-900/50",
    border: "border-zinc-300 dark:border-zinc-600",
    text: "text-zinc-700 dark:text-zinc-300",
    badge: "bg-zinc-400",
    badgeText: "text-white",
    icon: "fn",
  },
  component: {
    bg: "bg-cyan-50 dark:bg-cyan-950/50",
    border: "border-cyan-300 dark:border-cyan-600",
    text: "text-cyan-900 dark:text-cyan-100",
    badge: "bg-cyan-500",
    badgeText: "text-white",
    icon: "UI",
  },
};

export function BaseNode({ data, selected }: BaseNodeProps) {
  const style = nodeStyles[data.type] || nodeStyles.helper;

  // Get file name from path
  const fileName = data.filePath.split("/").pop()?.replace(".ts", "") || "";

  return (
    <div
      className={`
        min-w-[180px] max-w-[220px] rounded-lg border-2 shadow-sm transition-shadow
        ${style.bg} ${style.border}
        ${selected ? "shadow-lg ring-2 ring-blue-500 ring-offset-2 dark:ring-offset-zinc-900" : "hover:shadow-md"}
      `}
    >
      {/* Target handle (top) */}
      <Handle
        type="target"
        position={Position.Top}
        className="!h-3 !w-3 !border-2 !border-white !bg-zinc-400 dark:!border-zinc-800"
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
        <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
          {fileName}:{data.lineNumber}
        </p>
        {data.description && (
          <p className="mt-1 truncate text-xs text-zinc-600 dark:text-zinc-300">
            {data.description}
          </p>
        )}
      </div>

      {/* Source handle (bottom) */}
      <Handle
        type="source"
        position={Position.Bottom}
        className="!h-3 !w-3 !border-2 !border-white !bg-zinc-400 dark:!border-zinc-800"
      />
    </div>
  );
}

export default BaseNode;
