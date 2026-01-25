"use client";

import { Handle, Position } from "@xyflow/react";
import type { ConvexNodeType } from "@/lib/graph/types";

export interface GroupNodeData extends Record<string, unknown> {
  label: string;
  filePath: string;
  functionCount: number;
  nodeIds: string[];
  typeCounts: Record<ConvexNodeType, number>;
}

interface GroupNodeProps {
  id: string;
  data: GroupNodeData;
  selected?: boolean;
}

export function GroupNode({ data, selected }: GroupNodeProps) {

  // Get the dominant type for coloring
  const dominantType = Object.entries(data.typeCounts).reduce(
    (max, [type, count]) => (count > max.count ? { type, count } : max),
    { type: "helper" as string, count: 0 }
  ).type as ConvexNodeType;

  // Color based on dominant type
  const colorMap: Record<string, { bg: string; border: string; accent: string }> = {
    query: {
      bg: "bg-blue-50 dark:bg-blue-950/30",
      border: "border-blue-300 dark:border-blue-700",
      accent: "bg-blue-500",
    },
    mutation: {
      bg: "bg-orange-50 dark:bg-orange-950/30",
      border: "border-orange-300 dark:border-orange-700",
      accent: "bg-orange-500",
    },
    action: {
      bg: "bg-purple-50 dark:bg-purple-950/30",
      border: "border-purple-300 dark:border-purple-700",
      accent: "bg-purple-500",
    },
    internalQuery: {
      bg: "bg-blue-50/50 dark:bg-blue-950/20",
      border: "border-blue-200 dark:border-blue-800",
      accent: "bg-blue-400",
    },
    internalMutation: {
      bg: "bg-orange-50/50 dark:bg-orange-950/20",
      border: "border-orange-200 dark:border-orange-800",
      accent: "bg-orange-400",
    },
    internalAction: {
      bg: "bg-purple-50/50 dark:bg-purple-950/20",
      border: "border-purple-200 dark:border-purple-800",
      accent: "bg-purple-400",
    },
    httpAction: {
      bg: "bg-green-50 dark:bg-green-950/30",
      border: "border-green-300 dark:border-green-700",
      accent: "bg-green-500",
    },
    helper: {
      bg: "bg-zinc-50 dark:bg-zinc-900/50",
      border: "border-zinc-300 dark:border-zinc-700",
      accent: "bg-zinc-500",
    },
  };

  const colors = colorMap[dominantType] || colorMap.helper;

  // Type icons
  const typeIcons: Record<string, { icon: string; color: string }> = {
    query: { icon: "Q", color: "bg-blue-500" },
    mutation: { icon: "M", color: "bg-orange-500" },
    action: { icon: "A", color: "bg-purple-500" },
    internalQuery: { icon: "iQ", color: "bg-blue-400" },
    internalMutation: { icon: "iM", color: "bg-orange-400" },
    internalAction: { icon: "iA", color: "bg-purple-400" },
    httpAction: { icon: "H", color: "bg-green-500" },
    helper: { icon: "fn", color: "bg-zinc-400" },
  };

  return (
    <div
      className={`
        min-w-[200px] max-w-[260px] cursor-pointer rounded-xl border-2 shadow-md transition-all
        ${colors.bg} ${colors.border}
        ${selected ? "shadow-xl ring-2 ring-blue-500 ring-offset-2 dark:ring-offset-zinc-900" : "hover:shadow-lg hover:scale-[1.02]"}
      `}
    >
      {/* Target handle */}
      <Handle
        type="target"
        position={Position.Top}
        className="!h-4 !w-4 !border-2 !border-white !bg-zinc-400 dark:!border-zinc-800"
      />

      {/* Header */}
      <div className="flex items-center gap-3 border-b border-inherit px-4 py-3">
        <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${colors.accent}`}>
          <svg
            className="h-4 w-4 text-white"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"
            />
          </svg>
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="truncate font-semibold text-zinc-900 dark:text-zinc-100">
            {data.label}
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {data.functionCount} function{data.functionCount !== 1 ? "s" : ""}
          </p>
        </div>
      </div>

      {/* Function type breakdown */}
      <div className="px-4 py-3">
        <div className="flex flex-wrap gap-1.5">
          {Object.entries(data.typeCounts)
            .filter(([, count]) => count > 0)
            .map(([type, count]) => {
              const iconInfo = typeIcons[type] || typeIcons.helper;
              return (
                <span
                  key={type}
                  className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2 py-0.5 text-xs dark:bg-zinc-800/80"
                >
                  <span
                    className={`flex h-4 w-4 items-center justify-center rounded text-[10px] font-bold text-white ${iconInfo.color}`}
                  >
                    {iconInfo.icon}
                  </span>
                  <span className="text-zinc-600 dark:text-zinc-300">{count}</span>
                </span>
              );
            })}
        </div>
      </div>

      {/* Expand hint */}
      <div className="border-t border-inherit px-4 py-2 text-center">
        <span className="text-xs text-zinc-400 dark:text-zinc-500">
          Double-click to expand
        </span>
      </div>

      {/* Source handle */}
      <Handle
        type="source"
        position={Position.Bottom}
        className="!h-4 !w-4 !border-2 !border-white !bg-zinc-400 dark:!border-zinc-800"
      />
    </div>
  );
}

export default GroupNode;
