"use client";

import type { ViewMode } from "./ViewToggle";

const legendItems = [
  { type: "query", label: "Query", color: "bg-blue-500" },
  { type: "mutation", label: "Mutation", color: "bg-orange-500" },
  { type: "action", label: "Action", color: "bg-purple-500" },
  { type: "internal", label: "Internal", color: "bg-zinc-400", dashed: true },
  { type: "http", label: "HTTP", color: "bg-green-500" },
  { type: "component", label: "Component", color: "bg-cyan-500" },
];

const edgeItems = [
  { label: "Calls", style: "solid" },
  { label: "Schedules", style: "dashed" },
  { label: "Uses (UI)", style: "dotted", color: "bg-cyan-400" },
];

const workflowEdgeItems = [
  { label: "Schedule chain", style: "solid", color: "bg-purple-500" },
  { label: "Dimmed (non-workflow)", style: "solid", color: "bg-zinc-600" },
];

interface FlowLegendProps {
  viewMode?: ViewMode;
}

export function FlowLegend({ viewMode }: FlowLegendProps = {}) {
  return (
    <div className="glass-dark rounded-lg p-3">
      <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-400">
        Legend
      </h4>

      <div className="space-y-1.5">
        {legendItems.map((item) => (
          <div key={item.type} className="flex items-center gap-2">
            <div
              className={`h-3 w-3 rounded ${item.color} ${item.dashed ? "border border-dashed border-zinc-500" : ""}`}
            />
            <span className="text-xs text-zinc-300">{item.label}</span>
          </div>
        ))}
      </div>

      <div className="my-2 h-px bg-zinc-700" />

      <div className="space-y-1.5">
        {(viewMode === "workflow" ? workflowEdgeItems : edgeItems).map((item) => (
          <div key={item.label} className="flex items-center gap-2">
            <div className="flex h-3 w-6 items-center">
              <div
                className={`h-0.5 w-full ${item.color || "bg-violet-500/50"} ${item.style === "dashed" ? "border-t border-dashed border-violet-500/50 bg-transparent" : ""}`}
                style={item.style === "dashed" ? { borderStyle: "dashed" } : undefined}
              />
            </div>
            <span className="text-xs text-zinc-300">{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
