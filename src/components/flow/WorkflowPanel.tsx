"use client";

import type { Workflow } from "@/lib/graph/workflow-detector";

interface WorkflowPanelProps {
  workflows: Workflow[];
  selectedWorkflowId: string | null;
  onSelectWorkflow: (workflowId: string | null) => void;
}

// Step badge colors by type
const typeColors: Record<string, string> = {
  query: "bg-blue-500",
  mutation: "bg-orange-500",
  action: "bg-purple-500",
  internalQuery: "bg-blue-400",
  internalMutation: "bg-orange-400",
  internalAction: "bg-purple-400",
  helper: "bg-zinc-500",
};

export function WorkflowPanel({ workflows, selectedWorkflowId, onSelectWorkflow }: WorkflowPanelProps) {
  if (workflows.length === 0) {
    return (
      <div className="absolute left-4 top-4 z-20 w-64 rounded-xl bg-zinc-950/80 backdrop-blur-md border border-white/10 shadow-2xl shadow-black/50 p-4">
        <h3 className="flex items-center gap-2 text-sm font-medium text-zinc-300 mb-3">
          <svg className="h-4 w-4 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
          Workflows
        </h3>
        <p className="text-sm text-zinc-500">
          No workflow chains detected. Workflows are created when functions use <code className="text-xs bg-zinc-800 px-1 py-0.5 rounded">ctx.scheduler.runAfter</code> or <code className="text-xs bg-zinc-800 px-1 py-0.5 rounded">ctx.scheduler.runAt</code>.
        </p>
      </div>
    );
  }

  return (
    <div className="absolute left-4 top-4 bottom-4 z-20 w-64 flex flex-col rounded-xl bg-zinc-950/80 backdrop-blur-md border border-white/10 shadow-2xl shadow-black/50 overflow-hidden">
      {/* Header */}
      <div className="border-b border-white/5 px-4 py-3">
        <h3 className="flex items-center gap-2 text-sm font-medium text-zinc-300">
          <svg className="h-4 w-4 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
          Workflows
          <span className="rounded-full bg-purple-500/20 px-1.5 py-0.5 text-[10px] text-purple-300">
            {workflows.length}
          </span>
        </h3>
      </div>

      {/* Show all button */}
      {selectedWorkflowId && (
        <button
          onClick={() => onSelectWorkflow(null)}
          className="mx-3 mt-2 flex items-center gap-2 rounded-lg border border-zinc-700/30 bg-zinc-800/50 px-3 py-2 text-xs text-zinc-400 transition-colors hover:bg-violet-500/10 hover:text-violet-300"
        >
          <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Show all workflows
        </button>
      )}

      {/* Workflow list */}
      <div className="flex-1 overflow-y-auto py-2">
        {workflows.map((wf) => {
          const isSelected = selectedWorkflowId === wf.id;
          return (
            <button
              key={wf.id}
              onClick={() => onSelectWorkflow(isSelected ? null : wf.id)}
              className={`w-full text-left px-4 py-3 transition-all duration-150 ${
                isSelected
                  ? "bg-violet-500/15 border-l-2 border-violet-500"
                  : "hover:bg-white/5 border-l-2 border-transparent"
              }`}
            >
              <p className={`text-sm font-medium ${isSelected ? "text-zinc-100" : "text-zinc-300"}`}>
                {wf.name}
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                {wf.steps.length} step{wf.steps.length !== 1 ? "s" : ""}
              </p>
              {/* Step badges */}
              <div className="mt-2 flex items-center gap-1">
                {wf.steps.map((step, i) => (
                  <div key={step.nodeId} className="flex items-center gap-1">
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded text-[8px] font-bold text-white ${typeColors[step.type] || "bg-zinc-500"}`}
                      title={step.name}
                    >
                      {i + 1}
                    </span>
                    {i < wf.steps.length - 1 && (
                      <svg className="h-3 w-3 text-purple-500/50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    )}
                  </div>
                ))}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
