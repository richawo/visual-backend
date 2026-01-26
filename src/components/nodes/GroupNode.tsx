"use client";

import { Handle, Position } from "@xyflow/react";
import type { ConvexNodeType } from "@/lib/graph/types";

export interface GroupNodeData extends Record<string, unknown> {
  label: string;
  filePath: string;
  functionCount: number;
  nodeIds: string[];
  typeCounts: Record<ConvexNodeType, number>;
  dbOperationsSummary?: { reads: number; writes: number; deletes: number; tables: string[] };
  llmSummary?: string;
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

  // Color based on dominant type with white backgrounds and colored borders
  const colorMap: Record<string, { bg: string; border: string; accent: string; hoverGlow: string; selectedGlow: string }> = {
    query: {
      bg: "bg-white",
      border: "border-blue-500",
      accent: "bg-blue-500",
      hoverGlow: "hover:shadow-blue-500/25",
      selectedGlow: "shadow-blue-500/30",
    },
    mutation: {
      bg: "bg-white",
      border: "border-orange-500",
      accent: "bg-orange-500",
      hoverGlow: "hover:shadow-orange-500/25",
      selectedGlow: "shadow-orange-500/30",
    },
    action: {
      bg: "bg-white",
      border: "border-purple-500",
      accent: "bg-purple-500",
      hoverGlow: "hover:shadow-purple-500/25",
      selectedGlow: "shadow-purple-500/30",
    },
    internalQuery: {
      bg: "bg-white",
      border: "border-blue-400",
      accent: "bg-blue-400",
      hoverGlow: "hover:shadow-blue-500/20",
      selectedGlow: "shadow-blue-500/25",
    },
    internalMutation: {
      bg: "bg-white",
      border: "border-orange-400",
      accent: "bg-orange-400",
      hoverGlow: "hover:shadow-orange-500/20",
      selectedGlow: "shadow-orange-500/25",
    },
    internalAction: {
      bg: "bg-white",
      border: "border-purple-400",
      accent: "bg-purple-400",
      hoverGlow: "hover:shadow-purple-500/20",
      selectedGlow: "shadow-purple-500/25",
    },
    httpAction: {
      bg: "bg-white",
      border: "border-green-500",
      accent: "bg-green-500",
      hoverGlow: "hover:shadow-green-500/25",
      selectedGlow: "shadow-green-500/30",
    },
    helper: {
      bg: "bg-white",
      border: "border-zinc-400",
      accent: "bg-zinc-500",
      hoverGlow: "hover:shadow-zinc-500/25",
      selectedGlow: "shadow-zinc-500/30",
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
        min-w-[200px] max-w-[260px] cursor-pointer rounded-xl border-2 transition-all duration-200
        ${colors.bg} ${colors.border} ${colors.hoverGlow}
        ${selected ? `ring-2 ring-violet-500 ring-offset-2 ring-offset-white shadow-lg ${colors.selectedGlow} animate-pulse-subtle` : "hover:shadow-lg hover:scale-[1.02]"}
      `}
    >
      {/* Target handle */}
      <Handle
        type="target"
        position={Position.Top}
        className="!h-4 !w-4 !border-2 !border-zinc-800 !bg-zinc-400"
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
          <h3 className="truncate font-semibold text-zinc-800">
            {data.llmSummary || data.label}
          </h3>
          {data.llmSummary && (
            <p className="truncate text-xs text-zinc-500">{data.label}</p>
          )}
          <p className="text-xs text-zinc-500">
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
                  className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2 py-0.5 text-xs"
                >
                  <span
                    className={`flex h-4 w-4 items-center justify-center rounded text-[10px] font-bold text-white ${iconInfo.color}`}
                  >
                    {iconInfo.icon}
                  </span>
                  <span className="text-zinc-700">{count}</span>
                </span>
              );
            })}
        </div>
      </div>

      {/* DB operations summary */}
      {data.dbOperationsSummary && (data.dbOperationsSummary.reads > 0 || data.dbOperationsSummary.writes > 0 || data.dbOperationsSummary.deletes > 0) && (
        <div className="border-t border-inherit px-4 py-2">
          <div className="flex flex-wrap gap-1.5">
            {data.dbOperationsSummary.reads > 0 && (
              <span className="inline-flex items-center rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700">
                {data.dbOperationsSummary.reads} read{data.dbOperationsSummary.reads !== 1 ? "s" : ""}
              </span>
            )}
            {data.dbOperationsSummary.writes > 0 && (
              <span className="inline-flex items-center rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-700">
                {data.dbOperationsSummary.writes} write{data.dbOperationsSummary.writes !== 1 ? "s" : ""}
              </span>
            )}
            {data.dbOperationsSummary.deletes > 0 && (
              <span className="inline-flex items-center rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-medium text-red-700">
                {data.dbOperationsSummary.deletes} delete{data.dbOperationsSummary.deletes !== 1 ? "s" : ""}
              </span>
            )}
            {data.dbOperationsSummary.tables.length > 0 && (
              <span className="inline-flex items-center rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] text-zinc-600">
                {data.dbOperationsSummary.tables.join(", ")}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Expand hint */}
      <div className="border-t border-inherit px-4 py-2 text-center">
        <span className="text-xs text-zinc-500">
          Click to expand
        </span>
      </div>

      {/* Source handle */}
      <Handle
        type="source"
        position={Position.Bottom}
        className="!h-4 !w-4 !border-2 !border-zinc-800 !bg-zinc-400"
      />
    </div>
  );
}

export default GroupNode;
