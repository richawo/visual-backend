"use client";

import { useEffect, useState, RefObject } from "react";

interface FlowArrowProps {
  sourceRef: RefObject<HTMLElement | null>;
  targetRef: RefObject<HTMLElement | null>;
  color?: string;
  strokeWidth?: number;
  animated?: boolean;
}

export function FlowArrow({
  sourceRef,
  targetRef,
  color = "rgba(255, 255, 255, 0.9)",
  strokeWidth = 2.5,
  animated = true,
}: FlowArrowProps) {
  const [path, setPath] = useState<string>("");
  const [arrowTransform, setArrowTransform] = useState<string>("");

  useEffect(() => {
    const updatePath = () => {
      if (!sourceRef.current || !targetRef.current) return;

      const sourceRect = sourceRef.current.getBoundingClientRect();
      const targetRect = targetRef.current.getBoundingClientRect();

      // Start from the center-right of the source element
      const startX = sourceRect.right;
      const startY = sourceRect.top + sourceRect.height / 2;

      // End at the top-center of the target element (with offset for chevron)
      const endX = targetRect.left + targetRect.width / 2;
      const endY = targetRect.top - 14;

      // Single cubic bezier for a perfectly smooth arc
      // Both control points create a quarter-circle-like curve
      // CP1: far right at start height (horizontal exit)
      const cp1X = startX + (endX - startX) * 0.8;
      const cp1Y = startY;

      // CP2: at end X, closer to start Y (vertical entry)
      const cp2X = endX;
      const cp2Y = startY + (endY - startY) * 0.2;

      // Create smooth arc path
      const pathD = `M ${startX} ${startY} C ${cp1X} ${cp1Y}, ${cp2X} ${cp2Y}, ${endX} ${endY}`;
      setPath(pathD);

      // Calculate arrow rotation at the end point
      // For cubic bezier, tangent at t=1 is: 3 * (P3 - P2)
      const tangentX = 3 * (endX - cp2X);
      const tangentY = 3 * (endY - cp2Y);
      const angle = Math.atan2(tangentY, tangentX) * (180 / Math.PI);
      setArrowTransform(`translate(${endX}, ${endY}) rotate(${angle})`);
    };

    updatePath();
    window.addEventListener("resize", updatePath);
    window.addEventListener("scroll", updatePath);

    // Also update periodically for any layout shifts
    const interval = setInterval(updatePath, 100);

    return () => {
      window.removeEventListener("resize", updatePath);
      window.removeEventListener("scroll", updatePath);
      clearInterval(interval);
    };
  }, [sourceRef, targetRef]);

  if (!path) return null;

  return (
    <svg
      className="pointer-events-none fixed inset-0 z-[100] hidden md:block"
      style={{ width: "100vw", height: "100vh" }}
    >
      <defs>
        {/* Chevron arrowhead marker */}
        <marker
          id="flow-arrowhead"
          markerWidth="20"
          markerHeight="20"
          refX="10"
          refY="10"
          orient="auto"
          markerUnits="userSpaceOnUse"
        >
          <path
            d="M 3 3 L 13 10 L 3 17"
            fill="none"
            stroke={color}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={animated ? "animate-arrow-pulse" : ""}
          />
        </marker>

        {/* Glow filter for enhanced visibility */}
        <filter id="flow-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" result="coloredBlur" />
          <feMerge>
            <feMergeNode in="coloredBlur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Outer glow layer */}
      <path
        d={path}
        fill="none"
        stroke="rgba(139, 92, 246, 0.6)"
        strokeWidth={strokeWidth + 8}
        strokeOpacity={0.3}
        filter="url(#flow-glow)"
      />

      {/* Inner glow layer */}
      <path
        d={path}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth + 4}
        strokeOpacity={0.4}
      />

      {/* Main animated dashed path */}
      <path
        d={path}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeDasharray="10 8"
        strokeLinecap="round"
        markerEnd="url(#flow-arrowhead)"
        className={animated ? "animate-flow-dash" : ""}
      />
    </svg>
  );
}
