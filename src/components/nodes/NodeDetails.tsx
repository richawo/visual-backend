"use client";

import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Id, Doc } from "../../../convex/_generated/dataModel";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";

interface NodeDetailsProps {
  nodeId: Id<"nodes"> | null;
  projectId: Id<"projects">;
  onClose: () => void;
  onNavigateToNode?: (nodeId: string) => void;
  embedded?: boolean; // When true, hides close button (for sidebar view)
}

// Type badge component with premium styling
function TypeBadge({ type }: { type: string }) {
  const colors: Record<string, { bg: string; text: string; border: string }> = {
    query: { bg: "bg-blue-500/20", text: "text-blue-300", border: "border-blue-500/30" },
    mutation: { bg: "bg-orange-500/20", text: "text-orange-300", border: "border-orange-500/30" },
    action: { bg: "bg-purple-500/20", text: "text-purple-300", border: "border-purple-500/30" },
    internalQuery: { bg: "bg-blue-500/15", text: "text-blue-400", border: "border-blue-500/20" },
    internalMutation: { bg: "bg-orange-500/15", text: "text-orange-400", border: "border-orange-500/20" },
    internalAction: { bg: "bg-purple-500/15", text: "text-purple-400", border: "border-purple-500/20" },
    httpAction: { bg: "bg-green-500/20", text: "text-green-300", border: "border-green-500/30" },
    helper: { bg: "bg-zinc-500/20", text: "text-zinc-400", border: "border-zinc-500/30" },
    component: { bg: "bg-cyan-500/20", text: "text-cyan-300", border: "border-cyan-500/30" },
  };

  const style = colors[type] || colors.helper;

  return (
    <span className={`rounded-full border px-2.5 py-1 text-xs font-medium ${style.bg} ${style.text} ${style.border}`}>
      {type}
    </span>
  );
}

// Connection list item with premium styling
function ConnectionItem({
  node,
  edgeType,
  direction,
  onClick,
}: {
  node: Doc<"nodes">;
  edgeType: string;
  direction: "incoming" | "outgoing";
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="flex w-full items-center gap-2 rounded-lg border border-zinc-700/30 bg-zinc-800/50 p-3 text-left transition-all hover:bg-violet-500/10 hover:border-violet-500/30 hover:scale-[1.01]"
    >
      <div className="flex-1 min-w-0">
        <p className="truncate font-mono text-sm font-medium text-zinc-100">
          {node.name}
        </p>
        <p className="truncate text-xs text-zinc-400">
          {node.filePath.split("/").pop()}:{node.lineNumber}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-xs text-zinc-500">
          {edgeType}
        </span>
        <TypeBadge type={node.type} />
      </div>
    </button>
  );
}

export function NodeDetails({ nodeId, projectId, onClose, onNavigateToNode, embedded = false }: NodeDetailsProps) {
  // Fetch node details
  const node = useQuery(
    api.nodes.get,
    nodeId ? { id: nodeId } : "skip"
  );

  // Fetch code snippet
  const snippet = useQuery(
    api.snippets.getByNode,
    nodeId ? { nodeId } : "skip"
  );

  // Fetch all edges for this project to find connections
  const edges = useQuery(api.edges.listByProject, { projectId });
  const allNodes = useQuery(api.nodes.listByProject, { projectId });

  if (!nodeId) {
    return null;
  }

  if (node === undefined) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-zinc-700 border-t-violet-500" />
      </div>
    );
  }

  if (!node) {
    return (
      <div className="p-4 text-center text-zinc-400">
        Node not found
      </div>
    );
  }

  // Find incoming and outgoing connections
  const incomingEdges = edges?.filter((e) => e.targetNodeId === nodeId) || [];
  const outgoingEdges = edges?.filter((e) => e.sourceNodeId === nodeId) || [];

  type ConnectionItem = { node: Doc<"nodes">; edgeType: string };

  const incomingNodes: ConnectionItem[] = incomingEdges
    .map((e) => {
      const foundNode = allNodes?.find((n) => n._id === e.sourceNodeId);
      return foundNode ? { node: foundNode, edgeType: e.type as string } : null;
    })
    .filter((item): item is ConnectionItem => item !== null);

  const outgoingNodes: ConnectionItem[] = outgoingEdges
    .map((e) => {
      const foundNode = allNodes?.find((n) => n._id === e.targetNodeId);
      return foundNode ? { node: foundNode, edgeType: e.type as string } : null;
    })
    .filter((item): item is ConnectionItem => item !== null);

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className={`flex items-start justify-between border-b border-zinc-700/30 ${embedded ? "p-3" : "p-4"}`}>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h2 className={`truncate font-mono font-semibold text-zinc-100 ${embedded ? "text-sm" : "text-lg"}`}>
              {node.name}
            </h2>
            <TypeBadge type={node.type} />
          </div>
          <p className="mt-1 text-sm text-zinc-400">
            {node.filePath}:{node.lineNumber}
          </p>
        </div>
        {!embedded && (
          <button
            onClick={onClose}
            className="ml-2 rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-violet-500/20 hover:text-violet-300"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {/* Arguments & Return Type */}
        {(node.args || node.returns) && (
          <div className="border-b border-zinc-700/30 p-4">
            <h3 className="mb-3 text-sm font-medium text-zinc-300">
              Signature
            </h3>
            <div className="space-y-2">
              {node.args && (
                <div>
                  <span className="text-xs font-medium text-zinc-400">
                    Arguments:
                  </span>
                  <pre className="mt-1 overflow-x-auto rounded bg-zinc-800/50 border border-zinc-700/30 p-2 font-mono text-xs text-zinc-200">
                    {node.args}
                  </pre>
                </div>
              )}
              {node.returns && (
                <div>
                  <span className="text-xs font-medium text-zinc-400">
                    Returns:
                  </span>
                  <pre className="mt-1 overflow-x-auto rounded bg-zinc-800/50 border border-zinc-700/30 p-2 font-mono text-xs text-zinc-200">
                    {node.returns}
                  </pre>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Code Preview */}
        <div className="border-b border-zinc-700/30 p-4">
          <h3 className="mb-3 text-sm font-medium text-zinc-300">
            Source Code
          </h3>
          {snippet?.code ? (
            <div className="overflow-hidden rounded-lg border border-zinc-700/30">
              <SyntaxHighlighter
                language="typescript"
                style={oneDark}
                customStyle={{
                  margin: 0,
                  padding: "1rem",
                  fontSize: "0.75rem",
                  lineHeight: "1.5",
                  maxHeight: "300px",
                  background: "rgba(24, 24, 27, 0.5)",
                }}
                showLineNumbers
                wrapLines
              >
                {snippet.code}
              </SyntaxHighlighter>
            </div>
          ) : (
            <div className="rounded-lg bg-zinc-800/50 border border-zinc-700/30 p-4 text-center text-sm text-zinc-400">
              {snippet === undefined ? "Loading..." : "No source code available"}
            </div>
          )}
        </div>

        {/* Database Operations */}
        {node.dbOperations && node.dbOperations.length > 0 && (
          <div className="border-b border-zinc-700/30 p-4">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-medium text-zinc-300">
              <svg className="h-4 w-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" />
              </svg>
              Database Operations
              <span className="rounded-full bg-zinc-700/50 px-2 py-0.5 text-xs text-zinc-300">
                {node.dbOperations.length}
              </span>
            </h3>
            <div className="space-y-2">
              {node.dbOperations.map((op: { operation: string; table?: string; lineNumber: number }, i: number) => {
                const opColors: Record<string, { bg: string; text: string; border: string }> = {
                  query: { bg: "bg-emerald-500/15", text: "text-emerald-300", border: "border-emerald-500/30" },
                  get: { bg: "bg-emerald-500/15", text: "text-emerald-300", border: "border-emerald-500/30" },
                  insert: { bg: "bg-amber-500/15", text: "text-amber-300", border: "border-amber-500/30" },
                  patch: { bg: "bg-yellow-500/15", text: "text-yellow-300", border: "border-yellow-500/30" },
                  replace: { bg: "bg-yellow-500/15", text: "text-yellow-300", border: "border-yellow-500/30" },
                  delete: { bg: "bg-red-500/15", text: "text-red-300", border: "border-red-500/30" },
                };
                const colors = opColors[op.operation] || { bg: "bg-zinc-500/15", text: "text-zinc-300", border: "border-zinc-500/30" };
                return (
                  <div key={i} className={`flex items-center justify-between rounded-lg border p-3 ${colors.bg} ${colors.border}`}>
                    <div className="flex items-center gap-2">
                      <span className={`rounded-full border px-2 py-0.5 text-xs font-medium ${colors.bg} ${colors.text} ${colors.border}`}>
                        {op.operation}
                      </span>
                      {op.table && (
                        <span className="font-mono text-sm text-zinc-200">{op.table}</span>
                      )}
                    </div>
                    <span className="text-xs text-zinc-500">line {op.lineNumber}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Incoming Connections (Callers) */}
        <div className="border-b border-zinc-700/30 p-4">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-medium text-zinc-300">
            <svg className="h-4 w-4 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
            </svg>
            Called By
            <span className="rounded-full bg-zinc-700/50 px-2 py-0.5 text-xs text-zinc-300">
              {incomingNodes.length}
            </span>
          </h3>
          {incomingNodes.length > 0 ? (
            <div className="space-y-2">
              {incomingNodes.map(({ node: n, edgeType }) => (
                <ConnectionItem
                  key={n._id}
                  node={n}
                  edgeType={edgeType}
                  direction="incoming"
                  onClick={() => onNavigateToNode?.(n._id)}
                />
              ))}
            </div>
          ) : (
            <p className="text-sm text-zinc-500">
              No incoming calls
            </p>
          )}
        </div>

        {/* Outgoing Connections (Callees) */}
        <div className="p-4">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-medium text-zinc-300">
            <svg className="h-4 w-4 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
            </svg>
            Calls
            <span className="rounded-full bg-zinc-700/50 px-2 py-0.5 text-xs text-zinc-300">
              {outgoingNodes.length}
            </span>
          </h3>
          {outgoingNodes.length > 0 ? (
            <div className="space-y-2">
              {outgoingNodes.map(({ node: n, edgeType }) => (
                <ConnectionItem
                  key={n._id}
                  node={n}
                  edgeType={edgeType}
                  direction="outgoing"
                  onClick={() => onNavigateToNode?.(n._id)}
                />
              ))}
            </div>
          ) : (
            <p className="text-sm text-zinc-500">
              No outgoing calls
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
