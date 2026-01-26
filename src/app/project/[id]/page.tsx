"use client";

import { useParams } from "next/navigation";
import { useQuery, useMutation } from "convex/react";
import { useEffect, useState, useCallback, useMemo } from "react";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";
import Link from "next/link";
import { calculateNodePositions, buildGraph, buildGroupedGraph, buildPartiallyExpandedGraph, getFileGroups } from "@/lib/graph";
import { FlowDiagram, ViewToggle, FunctionsSidebar, type ViewMode } from "@/components/flow";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { SubtleAuroraBackground } from "@/components/background/SubtleAuroraBackground";

interface AnalysisState {
  status: "idle" | "analyzing" | "saving" | "done" | "error";
  message: string;
  progress?: number;
}

export default function ProjectPage() {
  const params = useParams();
  const projectId = params.id as Id<"projects">;

  const project = useQuery(api.projects.get, { id: projectId });
  const nodes = useQuery(api.nodes.listByProject, { projectId });
  const edges = useQuery(api.edges.listByProject, { projectId });

  const updateProjectStatus = useMutation(api.projects.updateStatus);
  const createNodes = useMutation(api.nodes.createMany);
  const createEdges = useMutation(api.edges.createMany);
  const createSnippets = useMutation(api.snippets.createMany);
  const updateNodePosition = useMutation(api.nodes.updatePosition);

  const [analysisState, setAnalysisState] = useState<AnalysisState>({
    status: "idle",
    message: "",
  });
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>("grouped");
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // Handle node click - show details panel for non-group nodes
  const handleNodeClick = useCallback((nodeId: string) => {
    // Don't show details for group nodes
    if (nodeId.startsWith("group-")) {
      return;
    }
    setSelectedNodeId(nodeId);
    setShowDetails(true);
  }, []);

  // Handle closing the details panel
  const handleCloseDetails = useCallback(() => {
    setShowDetails(false);
  }, []);

  // Handle navigating to a node from the details panel
  const handleNavigateToNode = useCallback((nodeId: string) => {
    setSelectedNodeId(nodeId);
    // If in grouped view, might need to expand the group containing this node
    // For now, switch to expanded view for simplicity
    setViewMode("expanded");
  }, []);

  // Handle view mode change
  const handleViewModeChange = useCallback((mode: ViewMode) => {
    setViewMode(mode);
    if (mode === "expanded") {
      setExpandedGroups(new Set()); // Clear expanded groups when showing all
    }
  }, []);

  // Handle group expansion
  const handleExpandGroup = useCallback((groupId: string) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      next.add(groupId);
      return next;
    });
  }, []);

  // Handle node double-click (expand group nodes)
  const handleNodeDoubleClick = useCallback((nodeId: string, nodeType: string) => {
    if (nodeType === "group") {
      handleExpandGroup(nodeId);
    }
  }, [handleExpandGroup]);

  // Handle collapse all (return to grouped view)
  const handleCollapseAll = useCallback(() => {
    setExpandedGroups(new Set());
    setViewMode("grouped");
  }, []);

  // Build breadcrumb items
  const breadcrumbItems = useMemo(() => {
    const items = [{ id: "root", label: "All Files" }];

    if (viewMode === "expanded" || expandedGroups.size > 0) {
      if (nodes) {
        const groups = getFileGroups(nodes);
        for (const groupId of expandedGroups) {
          const group = groups.find((g) => g.id === groupId);
          if (group) {
            items.push({ id: groupId, label: group.label });
          }
        }
      }
    }

    return items;
  }, [viewMode, expandedGroups, nodes]);

  // Handle breadcrumb navigation
  const handleBreadcrumbNavigate = useCallback((id: string) => {
    if (id === "root") {
      handleCollapseAll();
    } else {
      // Keep only this group expanded
      setExpandedGroups(new Set([id]));
    }
  }, [handleCollapseAll]);

  // Build the graph based on view mode
  const graph = useMemo(() => {
    if (!nodes || !edges) return null;

    if (viewMode === "expanded") {
      return buildGraph(nodes, edges, false);
    }

    if (expandedGroups.size > 0) {
      return buildPartiallyExpandedGraph(nodes, edges, expandedGroups);
    }

    return buildGroupedGraph(nodes, edges);
  }, [nodes, edges, viewMode, expandedGroups]);

  // Handle node position changes (persist to DB)
  const handleNodePositionChange = useCallback(
    async (nodeId: string, position: { x: number; y: number }) => {
      await updateNodePosition({
        id: nodeId as Id<"nodes">,
        position,
      });
    },
    [updateNodePosition]
  );

  const runAnalysis = useCallback(async () => {
    // Check if files exist in sessionStorage
    const filesJson = sessionStorage.getItem(`project-files-${projectId}`);
    if (!filesJson) {
      return; // No files to analyze
    }

    const files = JSON.parse(filesJson);

    setAnalysisState({ status: "analyzing", message: "Parsing TypeScript files..." });

    try {
      // Call the analyze API
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ files }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Analysis failed");
      }

      const { result, summary } = await response.json();

      setAnalysisState({
        status: "saving",
        message: `Found ${summary.totalFunctions} functions. Saving to database...`,
      });

      // Create a map to track node IDs by function identifier
      const nodeIdMap = new Map<string, Id<"nodes">>();

      // Calculate positions using dagre layout
      const positions = calculateNodePositions(result.functions, result.calls);

      // Prepare nodes for batch creation
      const nodesToCreate = result.functions.map(
        (fn: {
          name: string;
          filePath: string;
          lineNumber: number;
          type: string;
          args?: string;
          returns?: string;
        }) => {
          const key = `${fn.filePath}:${fn.name}`;
          const position = positions.get(key) || { x: 100, y: 100 };

          return {
            projectId,
            name: fn.name,
            filePath: fn.filePath,
            lineNumber: fn.lineNumber,
            type: fn.type as "query" | "mutation" | "action" | "internalQuery" | "internalMutation" | "internalAction" | "helper" | "component",
            position,
            args: fn.args,
            returns: fn.returns,
          };
        }
      );

      // Create all nodes
      const nodeIds = await createNodes({ nodes: nodesToCreate });

      // Map function identifiers to node IDs
      result.functions.forEach(
        (fn: { name: string; filePath: string }, index: number) => {
          const key = `${fn.filePath}:${fn.name}`;
          nodeIdMap.set(key, nodeIds[index] as Id<"nodes">);

          // Also map by module:function format (e.g., "users:get")
          // Handle paths like "/convex/users.ts" or "convex/users.ts"
          const moduleName = fn.filePath
            .replace(/^\/?(convex\/)?/, "") // Remove leading slash and convex/
            .replace(/\.(ts|tsx)$/, "");     // Remove extension
          nodeIdMap.set(`${moduleName}:${fn.name}`, nodeIds[index] as Id<"nodes">);
        }
      );

      // Create edges from function calls
      const edgesToCreate: {
        projectId: Id<"projects">;
        sourceNodeId: Id<"nodes">;
        targetNodeId: Id<"nodes">;
        type: "calls" | "queries" | "mutates" | "schedules" | "uses";
        label?: string;
      }[] = [];

      for (const call of result.calls) {
        // Find source node
        const sourceKey = `${call.filePath}:${call.from}`;
        const sourceNodeId = nodeIdMap.get(sourceKey);

        // Parse target reference (e.g., "api.users.get" or "internal.notifications.create")
        const targetMatch = call.to.match(/^(?:api|internal)\.(\w+)\.(\w+)$/);

        if (targetMatch && sourceNodeId) {
          const [, module, funcName] = targetMatch;
          const targetKey = `${module}:${funcName}`;
          const targetNodeId = nodeIdMap.get(targetKey);

          if (targetNodeId) {
            edgesToCreate.push({
              projectId,
              sourceNodeId,
              targetNodeId,
              type: call.type === "scheduler" ? "schedules" : "calls",
              label: call.type,
            });
          }
        }
      }

      if (edgesToCreate.length > 0) {
        await createEdges({ edges: edgesToCreate });
      }

      // Create code snippets
      const snippetsToCreate = result.functions.map(
        (fn: { code: string }, index: number) => ({
          nodeId: nodeIds[index] as Id<"nodes">,
          code: fn.code,
        })
      );

      if (snippetsToCreate.length > 0) {
        await createSnippets({ snippets: snippetsToCreate });
      }

      // Create component nodes (UI components that use Convex hooks)
      if (result.components && result.components.length > 0) {
        const componentNodesToCreate = result.components.map(
          (comp: { name: string; filePath: string; lineNumber: number }, index: number) => ({
            projectId,
            name: comp.name,
            filePath: comp.filePath,
            lineNumber: comp.lineNumber,
            type: "component" as const,
            position: { x: -300, y: index * 120 }, // Position components to the left
          })
        );

        const componentNodeIds = await createNodes({ nodes: componentNodesToCreate });

        // Map component names to node IDs
        const componentIdMap = new Map<string, Id<"nodes">>();
        result.components.forEach(
          (comp: { name: string; filePath: string }, index: number) => {
            const key = `${comp.filePath}:${comp.name}`;
            componentIdMap.set(key, componentNodeIds[index] as Id<"nodes">);
          }
        );

        // Create edges from components to backend functions
        if (result.componentCalls && result.componentCalls.length > 0) {
          const componentEdgesToCreate: typeof edgesToCreate = [];

          for (const call of result.componentCalls) {
            const componentKey = `${call.componentFile}:${call.componentName}`;
            const componentNodeId = componentIdMap.get(componentKey);

            // Parse API reference (e.g., "api.users.get")
            const apiMatch = call.apiReference.match(/^api\.(\w+)\.(\w+)/);
            if (apiMatch && componentNodeId) {
              const [, module, funcName] = apiMatch;
              const targetKey = `${module}:${funcName}`;
              const targetNodeId = nodeIdMap.get(targetKey);

              if (targetNodeId) {
                componentEdgesToCreate.push({
                  projectId,
                  sourceNodeId: componentNodeId,
                  targetNodeId,
                  type: "uses",
                  label: call.hookType,
                });
              }
            }
          }

          if (componentEdgesToCreate.length > 0) {
            await createEdges({ edges: componentEdgesToCreate });
          }
        }
      }

      // Update project status
      await updateProjectStatus({
        id: projectId,
        status: "ready",
        fileCount: summary.files.length,
      });

      // Clear sessionStorage
      sessionStorage.removeItem(`project-files-${projectId}`);

      setAnalysisState({
        status: "done",
        message: `Analysis complete! Found ${summary.totalFunctions} functions.`,
      });
    } catch (error) {
      console.error("Analysis error:", error);

      await updateProjectStatus({
        id: projectId,
        status: "error",
        errorMessage: error instanceof Error ? error.message : "Analysis failed",
      });

      setAnalysisState({
        status: "error",
        message: error instanceof Error ? error.message : "Analysis failed",
      });
    }
  }, [projectId, createNodes, createEdges, createSnippets, updateProjectStatus]);

  // Run analysis when component mounts and project is processing
  useEffect(() => {
    if (project?.status === "processing" && analysisState.status === "idle") {
      runAnalysis();
    }
  }, [project?.status, analysisState.status, runAnalysis]);

  // Loading state
  if (project === undefined) {
    return (
      <div className="relative flex min-h-screen items-center justify-center">
        <SubtleAuroraBackground />
        <div className="text-center">
          <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-zinc-700 border-t-violet-500" />
          <p className="text-zinc-400">Loading project...</p>
        </div>
      </div>
    );
  }

  // Not found
  if (project === null) {
    return (
      <div className="relative flex min-h-screen items-center justify-center">
        <SubtleAuroraBackground />
        <div className="text-center">
          <h1 className="text-2xl font-bold text-zinc-50">
            Project not found
          </h1>
          <p className="mt-2 text-zinc-400">
            This project may have been deleted.
          </p>
          <Link
            href="/"
            className="mt-4 inline-block text-violet-400 hover:text-violet-300 hover:underline"
          >
            Go back home
          </Link>
        </div>
      </div>
    );
  }

  const isAnalyzing =
    analysisState.status === "analyzing" || analysisState.status === "saving";

  // Calculate stats for the header
  const queryCount = nodes?.filter((n) => n.type === "query").length ?? 0;
  const mutationCount = nodes?.filter((n) => n.type === "mutation").length ?? 0;
  const actionCount = nodes?.filter((n) => n.type === "action").length ?? 0;
  const totalFunctions = nodes?.length ?? 0;
  const totalConnections = edges?.length ?? 0;

  return (
    <div className="relative flex h-screen flex-col overflow-hidden">
      <SubtleAuroraBackground />
      {/* Minimal Header */}
      <header className="relative z-10 flex items-center justify-between border-b border-white/5 bg-zinc-950/50 backdrop-blur-sm px-4 py-2.5">
        <div className="flex items-center gap-4">
          <Link
            href="/"
            className="flex items-center gap-2 text-zinc-400 transition-colors hover:text-violet-300"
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
                d="M10 19l-7-7m0 0l7-7m-7 7h18"
              />
            </svg>
          </Link>
          <h1 className="font-semibold text-zinc-100">
            {project.name}
          </h1>

          {/* Inline Stats - only show when ready */}
          {project.status === "ready" && nodes && (
            <div className="flex items-center gap-1 text-sm">
              <span className="text-zinc-500">|</span>
              <span className="text-zinc-400">{totalFunctions}</span>
              <span className="text-zinc-500">fn</span>
              <span className="mx-1 text-zinc-600">&bull;</span>
              <span className="text-zinc-400">{totalConnections}</span>
              <span className="text-zinc-500">conn</span>
              <span className="mx-1 text-zinc-600">&bull;</span>
              <span className="text-blue-400">{queryCount}Q</span>
              <span className="mx-1 text-zinc-600">&bull;</span>
              <span className="text-orange-400">{mutationCount}M</span>
              {actionCount > 0 && (
                <>
                  <span className="mx-1 text-zinc-600">&bull;</span>
                  <span className="text-purple-400">{actionCount}A</span>
                </>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-3">
          {/* View Toggle - only show when ready */}
          {project.status === "ready" && nodes && (
            <ViewToggle mode={viewMode} onChange={handleViewModeChange} />
          )}

          {/* Status indicator */}
          <div className="flex items-center gap-2">
            <div className={`h-2 w-2 rounded-full ${
              project.status === "ready" ? "bg-green-500"
                : project.status === "processing" ? "bg-yellow-500 animate-pulse"
                : "bg-red-500"
            }`} />
            <span className="text-xs text-zinc-500">
              {isAnalyzing ? analysisState.status : project.status}
            </span>
          </div>
        </div>
      </header>

      {/* Main content - full screen */}
      <main className="relative z-10 flex flex-1 overflow-hidden">
        {project.status === "processing" || isAnalyzing ? (
          <div className="flex flex-1 items-center justify-center">
            <div className="text-center">
              <div className="mx-auto mb-6 h-12 w-12 animate-spin rounded-full border-4 border-zinc-700 border-t-violet-500" />
              <h2 className="text-xl font-semibold text-zinc-50">
                {analysisState.status === "analyzing"
                  ? "Analyzing your backend..."
                  : analysisState.status === "saving"
                    ? "Saving results..."
                    : "Processing..."}
              </h2>
              <p className="mt-2 text-zinc-400">
                {analysisState.message || "Parsing TypeScript files and building the function graph."}
              </p>
            </div>
          </div>
        ) : project.status === "error" ? (
          <div className="flex flex-1 items-center justify-center">
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-500/20 border border-red-500/30">
                <svg
                  className="h-6 w-6 text-red-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <h2 className="text-xl font-semibold text-zinc-50">
                Analysis failed
              </h2>
              <p className="mt-2 text-zinc-400">
                {project.errorMessage || "An unknown error occurred."}
              </p>
              <Link
                href="/"
                className="mt-4 inline-block text-violet-400 hover:text-violet-300 hover:underline"
              >
                Try uploading again
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* Full-screen Flow Diagram */}
            <div className="flex flex-1 flex-col overflow-hidden">
              {/* Breadcrumbs bar - only show when expanded */}
              {(expandedGroups.size > 0 || viewMode === "expanded") && (
                <div className="flex items-center justify-between border-b border-white/5 bg-zinc-950/30 px-4 py-2">
                  <Breadcrumbs
                    items={breadcrumbItems}
                    onNavigate={handleBreadcrumbNavigate}
                  />
                  {expandedGroups.size > 0 && (
                    <button
                      onClick={handleCollapseAll}
                      className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-zinc-400 transition-colors hover:bg-violet-500/20 hover:text-violet-300"
                    >
                      <svg
                        className="h-3.5 w-3.5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                        />
                      </svg>
                      Reset
                    </button>
                  )}
                </div>
              )}
              {/* Flow diagram fills remaining space */}
              <div className="flex-1">
                {graph && (
                  <FlowDiagram
                    initialNodes={graph.nodes}
                    initialEdges={graph.edges}
                    onNodeClick={handleNodeClick}
                    onNodeDoubleClick={handleNodeDoubleClick}
                    onNodePositionChange={handleNodePositionChange}
                  />
                )}
              </div>
            </div>

            {/* Functions Sidebar */}
            {graph && (
              <FunctionsSidebar
                nodes={graph.nodes}
                selectedNodeId={selectedNodeId}
                onFunctionClick={handleNodeClick}
                isCollapsed={isSidebarCollapsed}
                onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
                showDetails={showDetails}
                onCloseDetails={handleCloseDetails}
                projectId={projectId}
                onNavigateToNode={handleNavigateToNode}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
