"use client";

import { Handle, Position } from "@xyflow/react";
import type { ConvexNodeData, ConvexNodeType } from "@/lib/graph/types";

interface BaseNodeProps {
  data: ConvexNodeData;
  selected?: boolean;
}

// Color configurations for each node type with white backgrounds and colored borders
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
    bg: "bg-white",
    border: "border-blue-500",
    text: "text-zinc-800",
    badge: "bg-blue-500",
    badgeText: "text-white",
    icon: "Q",
    selectedGlow: "shadow-lg shadow-blue-500/30",
    hoverGlow: "hover:shadow-md hover:shadow-blue-500/25",
  },
  mutation: {
    bg: "bg-white",
    border: "border-orange-500",
    text: "text-zinc-800",
    badge: "bg-orange-500",
    badgeText: "text-white",
    icon: "M",
    selectedGlow: "shadow-lg shadow-orange-500/30",
    hoverGlow: "hover:shadow-md hover:shadow-orange-500/25",
  },
  action: {
    bg: "bg-white",
    border: "border-purple-500",
    text: "text-zinc-800",
    badge: "bg-purple-500",
    badgeText: "text-white",
    icon: "A",
    selectedGlow: "shadow-lg shadow-purple-500/30",
    hoverGlow: "hover:shadow-md hover:shadow-purple-500/25",
  },
  internalQuery: {
    bg: "bg-white",
    border: "border-blue-400 border-dashed",
    text: "text-zinc-800",
    badge: "bg-blue-400",
    badgeText: "text-white",
    icon: "iQ",
    selectedGlow: "shadow-lg shadow-blue-500/25",
    hoverGlow: "hover:shadow-md hover:shadow-blue-500/20",
  },
  internalMutation: {
    bg: "bg-white",
    border: "border-orange-400 border-dashed",
    text: "text-zinc-800",
    badge: "bg-orange-400",
    badgeText: "text-white",
    icon: "iM",
    selectedGlow: "shadow-lg shadow-orange-500/25",
    hoverGlow: "hover:shadow-md hover:shadow-orange-500/20",
  },
  internalAction: {
    bg: "bg-white",
    border: "border-purple-400 border-dashed",
    text: "text-zinc-800",
    badge: "bg-purple-400",
    badgeText: "text-white",
    icon: "iA",
    selectedGlow: "shadow-lg shadow-purple-500/25",
    hoverGlow: "hover:shadow-md hover:shadow-purple-500/20",
  },
  httpAction: {
    bg: "bg-white",
    border: "border-green-500",
    text: "text-zinc-800",
    badge: "bg-green-500",
    badgeText: "text-white",
    icon: "H",
    selectedGlow: "shadow-lg shadow-green-500/30",
    hoverGlow: "hover:shadow-md hover:shadow-green-500/25",
  },
  helper: {
    bg: "bg-white",
    border: "border-zinc-400",
    text: "text-zinc-800",
    badge: "bg-zinc-500",
    badgeText: "text-white",
    icon: "fn",
    selectedGlow: "shadow-lg shadow-zinc-500/30",
    hoverGlow: "hover:shadow-md hover:shadow-zinc-500/25",
  },
  component: {
    bg: "bg-white",
    border: "border-cyan-500",
    text: "text-zinc-800",
    badge: "bg-cyan-500",
    badgeText: "text-white",
    icon: "UI",
    selectedGlow: "shadow-lg shadow-cyan-500/30",
    hoverGlow: "hover:shadow-md hover:shadow-cyan-500/25",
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
        ${selected ? `ring-2 ring-violet-500 ring-offset-2 ring-offset-white ${style.selectedGlow} animate-pulse-subtle` : ""}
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
        <p className="truncate text-xs text-zinc-500">
          {fileName}:{data.lineNumber}
        </p>
        {data.description && (
          <p className="mt-1 truncate text-xs text-zinc-600">
            {data.description}
          </p>
        )}
        {/* DB operation badges */}
        {data.dbOperations && data.dbOperations.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {data.dbOperations.map((op, i) => {
              const opColors: Record<string, string> = {
                query: "bg-emerald-100 text-emerald-700",
                get: "bg-emerald-100 text-emerald-700",
                insert: "bg-amber-100 text-amber-700",
                patch: "bg-yellow-100 text-yellow-700",
                replace: "bg-yellow-100 text-yellow-700",
                delete: "bg-red-100 text-red-700",
              };
              const opLabels: Record<string, string> = {
                query: "reads",
                get: "gets",
                insert: "inserts",
                patch: "patches",
                replace: "replaces",
                delete: "deletes",
              };
              const colorClass = opColors[op.operation] || "bg-zinc-100 text-zinc-600";
              const label = opLabels[op.operation] || op.operation;
              return (
                <span
                  key={i}
                  className={`inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-medium ${colorClass}`}
                >
                  {label}{op.table ? ` ${op.table}` : ""}
                </span>
              );
            })}
          </div>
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
