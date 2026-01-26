"use client";

import { useReactFlow } from "@xyflow/react";

interface FlowControlsProps {
  onFitView?: () => void;
}

export function FlowControls({ onFitView }: FlowControlsProps) {
  const { zoomIn, zoomOut, fitView } = useReactFlow();

  const handleFitView = () => {
    fitView({ padding: 0.2, duration: 300 });
    onFitView?.();
  };

  return (
    <div className="glass-dark absolute bottom-4 left-4 z-10 flex flex-col gap-1 rounded-lg p-1">
      <button
        onClick={() => zoomIn({ duration: 200 })}
        className="flex h-8 w-8 items-center justify-center rounded text-zinc-300 transition-colors hover:bg-violet-500/20 hover:text-violet-300"
        title="Zoom in"
      >
        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
        </svg>
      </button>

      <button
        onClick={() => zoomOut({ duration: 200 })}
        className="flex h-8 w-8 items-center justify-center rounded text-zinc-300 transition-colors hover:bg-violet-500/20 hover:text-violet-300"
        title="Zoom out"
      >
        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
        </svg>
      </button>

      <div className="my-1 h-px bg-zinc-700" />

      <button
        onClick={handleFitView}
        className="flex h-8 w-8 items-center justify-center rounded text-zinc-300 transition-colors hover:bg-violet-500/20 hover:text-violet-300"
        title="Fit to view"
      >
        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"
          />
        </svg>
      </button>
    </div>
  );
}
