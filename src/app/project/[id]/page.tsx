"use client";

import { useParams } from "next/navigation";
import { useQuery, useMutation } from "convex/react";
import { useEffect, useState, useCallback, useMemo } from "react";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";
import Link from "next/link";
import { calculateNodePositions, buildGraph, buildGroupedGraph, buildPartiallyExpandedGraph, getFileGroups } from "@/lib/graph";
import { FlowDiagram, ViewToggle, type ViewMode } from "@/components/flow";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { NodeDetails } from "@/components/nodes/NodeDetails";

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
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-zinc-950">
        <div className="text-center">
          <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-900 dark:border-zinc-700 dark:border-t-zinc-100" />
          <p className="text-zinc-600 dark:text-zinc-400">Loading project...</p>
        </div>
      </div>
    );
  }

  // Not found
  if (project === null) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-zinc-950">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
            Project not found
          </h1>
          <p className="mt-2 text-zinc-600 dark:text-zinc-400">
            This project may have been deleted.
          </p>
          <Link
            href="/"
            className="mt-4 inline-block text-blue-600 hover:underline dark:text-blue-400"
          >
            Go back home
          </Link>
        </div>
      </div>
    );
  }

  const isAnalyzing =
    analysisState.status === "analyzing" || analysisState.status === "saving";

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      {/* Header */}
      <header className="border-b border-zinc-200 bg-white px-6 py-4 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200"
            >
              <svg
                className="h-5 w-5"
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
            <div>
              <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">
                {project.name}
              </h1>
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                {project.fileCount
                  ? `${project.fileCount} files analyzed`
                  : isAnalyzing
                    ? analysisState.message
                    : "Processing..."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span
              className={`rounded-full px-3 py-1 text-sm font-medium ${
                project.status === "ready"
                  ? "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300"
                  : project.status === "processing"
                    ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300"
                    : "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300"
              }`}
            >
              {isAnalyzing ? analysisState.status : project.status}
            </span>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="p-6">
        {project.status === "processing" || isAnalyzing ? (
          <div className="mx-auto max-w-md pt-20 text-center">
            <div className="mx-auto mb-6 h-12 w-12 animate-spin rounded-full border-4 border-zinc-200 border-t-blue-600 dark:border-zinc-700 dark:border-t-blue-400" />
            <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">
              {analysisState.status === "analyzing"
                ? "Analyzing your backend..."
                : analysisState.status === "saving"
                  ? "Saving results..."
                  : "Processing..."}
            </h2>
            <p className="mt-2 text-zinc-600 dark:text-zinc-400">
              {analysisState.message || "Parsing TypeScript files and building the function graph."}
            </p>
          </div>
        ) : project.status === "error" ? (
          <div className="mx-auto max-w-md pt-20 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 dark:bg-red-900">
              <svg
                className="h-6 w-6 text-red-600 dark:text-red-400"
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
            <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">
              Analysis failed
            </h2>
            <p className="mt-2 text-zinc-600 dark:text-zinc-400">
              {project.errorMessage || "An unknown error occurred."}
            </p>
            <Link
              href="/"
              className="mt-4 inline-block text-blue-600 hover:underline dark:text-blue-400"
            >
              Try uploading again
            </Link>
          </div>
        ) : (
          <div className="mx-auto max-w-7xl">
            <div className="mb-6 rounded-lg border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                Analysis Complete
              </h2>
              <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="rounded-lg bg-zinc-50 p-4 dark:bg-zinc-800">
                  <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
                    {nodes?.length ?? 0}
                  </p>
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">
                    Functions
                  </p>
                </div>
                <div className="rounded-lg bg-zinc-50 p-4 dark:bg-zinc-800">
                  <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
                    {edges?.length ?? 0}
                  </p>
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">
                    Connections
                  </p>
                </div>
                <div className="rounded-lg bg-blue-50 p-4 dark:bg-blue-900/30">
                  <p className="text-2xl font-bold text-blue-700 dark:text-blue-300">
                    {nodes?.filter((n) => n.type === "query").length ?? 0}
                  </p>
                  <p className="text-sm text-blue-600 dark:text-blue-400">
                    Queries
                  </p>
                </div>
                <div className="rounded-lg bg-orange-50 p-4 dark:bg-orange-900/30">
                  <p className="text-2xl font-bold text-orange-700 dark:text-orange-300">
                    {nodes?.filter((n) => n.type === "mutation").length ?? 0}
                  </p>
                  <p className="text-sm text-orange-600 dark:text-orange-400">
                    Mutations
                  </p>
                </div>
              </div>

              {/* Function list */}
              {nodes && nodes.length > 0 && (
                <div className="mt-6">
                  <h3 className="mb-3 text-sm font-medium text-zinc-700 dark:text-zinc-300">
                    Detected Functions
                  </h3>
                  <div className="max-h-64 overflow-y-auto rounded-lg border border-zinc-200 dark:border-zinc-700">
                    <table className="w-full text-sm">
                      <thead className="sticky top-0 bg-zinc-100 dark:bg-zinc-800">
                        <tr>
                          <th className="px-4 py-2 text-left font-medium text-zinc-600 dark:text-zinc-400">
                            Name
                          </th>
                          <th className="px-4 py-2 text-left font-medium text-zinc-600 dark:text-zinc-400">
                            Type
                          </th>
                          <th className="px-4 py-2 text-left font-medium text-zinc-600 dark:text-zinc-400">
                            File
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-200 dark:divide-zinc-700">
                        {nodes.map((node) => (
                          <tr
                            key={node._id}
                            className="hover:bg-zinc-50 dark:hover:bg-zinc-800"
                          >
                            <td className="px-4 py-2 font-mono text-zinc-900 dark:text-zinc-100">
                              {node.name}
                            </td>
                            <td className="px-4 py-2">
                              <span
                                className={`rounded px-2 py-0.5 text-xs font-medium ${
                                  node.type === "query"
                                    ? "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300"
                                    : node.type === "mutation"
                                      ? "bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300"
                                      : node.type === "action"
                                        ? "bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300"
                                        : "bg-zinc-100 text-zinc-700 dark:bg-zinc-700 dark:text-zinc-300"
                                }`}
                              >
                                {node.type}
                              </span>
                            </td>
                            <td className="px-4 py-2 text-zinc-500 dark:text-zinc-400">
                              {node.filePath}:{node.lineNumber}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            {/* React Flow Diagram with optional details panel */}
            <div className="flex gap-4">
              {/* Main diagram */}
              <div className={`overflow-hidden rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900 transition-all ${showDetails ? "flex-1" : "w-full"}`}>
                {/* View Controls */}
                <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3 dark:border-zinc-700">
                  <div className="flex items-center gap-4">
                    <ViewToggle mode={viewMode} onChange={handleViewModeChange} />
                    {(expandedGroups.size > 0 || viewMode === "expanded") && (
                      <Breadcrumbs
                        items={breadcrumbItems}
                        onNavigate={handleBreadcrumbNavigate}
                      />
                    )}
                  </div>
                  {expandedGroups.size > 0 && (
                    <button
                      onClick={handleCollapseAll}
                      className="flex items-center gap-1 rounded-md px-3 py-1.5 text-sm text-zinc-500 hover:bg-zinc-100 hover:text-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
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
                          d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                        />
                      </svg>
                      Reset View
                    </button>
                  )}
                </div>
                <div className="h-[600px]">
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

              {/* Details panel */}
              {showDetails && (
                <div className="w-96 flex-shrink-0 overflow-hidden rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
                  <NodeDetails
                    nodeId={selectedNodeId as Id<"nodes"> | null}
                    projectId={projectId}
                    onClose={handleCloseDetails}
                    onNavigateToNode={handleNavigateToNode}
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
