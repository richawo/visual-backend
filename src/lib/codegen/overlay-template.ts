/**
 * Template for the __convex-dev-overlay.tsx file that gets injected
 * into the user's frontend code.
 */
export function generateOverlayComponent(visualizerBaseUrl: string): string {
  return `// [Visual Backend] Auto-generated dev overlay component
// This file provides hover tooltips linking to the Visual Backend visualizer.
// Safe to delete — only active in development mode.
"use client";

import React, { useState, useRef, useEffect } from "react";

interface ConvexDevOverlayProps {
  children: React.ReactNode;
  componentName: string;
  hooks: Array<{ hookType: string; apiReference: string; nodeId?: string }>;
  projectId?: string;
}

const VISUALIZER_URL = "${visualizerBaseUrl}";

export function ConvexDevOverlay({
  children,
  componentName,
  hooks,
  projectId,
}: ConvexDevOverlayProps) {
  // No-op in production
  if (process.env.NODE_ENV !== "development") {
    return <>{children}</>;
  }

  const [showTooltip, setShowTooltip] = useState(false);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });
  const ref = useRef<HTMLDivElement>(null);

  const handleMouseEnter = (e: React.MouseEvent) => {
    setTooltipPos({ x: e.clientX + 10, y: e.clientY + 10 });
    setShowTooltip(true);
  };

  const handleMouseLeave = () => {
    setShowTooltip(false);
  };

  useEffect(() => {
    const handleMove = (e: MouseEvent) => {
      if (showTooltip) {
        setTooltipPos({ x: e.clientX + 10, y: e.clientY + 10 });
      }
    };
    window.addEventListener("mousemove", handleMove);
    return () => window.removeEventListener("mousemove", handleMove);
  }, [showTooltip]);

  if (hooks.length === 0) {
    return <>{children}</>;
  }

  return (
    <div
      ref={ref}
      style={{ display: "contents" }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {children}
      {showTooltip && (
        <div
          style={{
            position: "fixed",
            left: tooltipPos.x,
            top: tooltipPos.y,
            zIndex: 99999,
            background: "rgba(15, 15, 20, 0.95)",
            border: "1px solid rgba(139, 92, 246, 0.3)",
            borderRadius: "8px",
            padding: "8px 12px",
            maxWidth: "300px",
            boxShadow: "0 4px 20px rgba(0,0,0,0.5)",
            pointerEvents: "auto",
            fontFamily: "system-ui, -apple-system, sans-serif",
          }}
        >
          <div style={{ fontSize: "11px", color: "#a78bfa", fontWeight: 600, marginBottom: "4px" }}>
            {componentName}
          </div>
          {hooks.map((hook, i) => {
            const url = hook.nodeId && projectId
              ? \`\${VISUALIZER_URL}/project/\${projectId}?highlight=\${hook.nodeId}\`
              : null;
            return (
              <div key={i} style={{ fontSize: "11px", color: "#d4d4d8", padding: "2px 0" }}>
                <span style={{ color: "#06b6d4" }}>{hook.hookType}</span>
                {" → "}
                {url ? (
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "#818cf8", textDecoration: "underline" }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    {hook.apiReference}
                  </a>
                ) : (
                  <span style={{ color: "#a1a1aa" }}>{hook.apiReference}</span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
`;
}
