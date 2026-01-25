"use client";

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

export function FlowLegend() {
  return (
    <div className="absolute right-4 top-4 z-10 rounded-lg border border-zinc-200 bg-white/95 p-3 shadow-lg backdrop-blur-sm dark:border-zinc-700 dark:bg-zinc-800/95">
      <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        Legend
      </h4>

      <div className="space-y-1.5">
        {legendItems.map((item) => (
          <div key={item.type} className="flex items-center gap-2">
            <div
              className={`h-3 w-3 rounded ${item.color} ${item.dashed ? "border border-dashed border-zinc-400" : ""}`}
            />
            <span className="text-xs text-zinc-600 dark:text-zinc-300">{item.label}</span>
          </div>
        ))}
      </div>

      <div className="my-2 h-px bg-zinc-200 dark:bg-zinc-600" />

      <div className="space-y-1.5">
        {edgeItems.map((item) => (
          <div key={item.label} className="flex items-center gap-2">
            <div className="flex h-3 w-6 items-center">
              <div
                className={`h-0.5 w-full bg-zinc-400 ${item.style === "dashed" ? "border-t border-dashed border-zinc-400 bg-transparent" : ""}`}
                style={item.style === "dashed" ? { borderStyle: "dashed" } : undefined}
              />
            </div>
            <span className="text-xs text-zinc-600 dark:text-zinc-300">{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
