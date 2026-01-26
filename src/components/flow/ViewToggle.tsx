"use client";

export type ViewMode = "grouped" | "expanded" | "workflow";

interface ViewToggleProps {
  mode: ViewMode;
  onChange: (mode: ViewMode) => void;
  workflowCount?: number;
}

export function ViewToggle({ mode, onChange, workflowCount = 0 }: ViewToggleProps) {
  return (
    <div className="glass-dark inline-flex rounded-lg p-1">
      <button
        onClick={() => onChange("grouped")}
        className={`flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
          mode === "grouped"
            ? "bg-violet-500/20 text-violet-300"
            : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-700/50"
        }`}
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
            d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2z"
          />
        </svg>
        By File
      </button>
      <button
        onClick={() => onChange("expanded")}
        className={`flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
          mode === "expanded"
            ? "bg-violet-500/20 text-violet-300"
            : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-700/50"
        }`}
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
            d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z"
          />
        </svg>
        All Functions
      </button>
      <button
        onClick={() => onChange("workflow")}
        className={`flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
          mode === "workflow"
            ? "bg-violet-500/20 text-violet-300"
            : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-700/50"
        }`}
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
            d="M13 10V3L4 14h7v7l9-11h-7z"
          />
        </svg>
        Workflows
        {workflowCount > 0 && (
          <span className="rounded-full bg-purple-500/20 px-1.5 py-0.5 text-[10px] text-purple-300">
            {workflowCount}
          </span>
        )}
      </button>
    </div>
  );
}
