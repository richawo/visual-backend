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
}

// Type badge component
function TypeBadge({ type }: { type: string }) {
  const colors: Record<string, { bg: string; text: string }> = {
    query: { bg: "bg-blue-100 dark:bg-blue-900", text: "text-blue-700 dark:text-blue-300" },
    mutation: { bg: "bg-orange-100 dark:bg-orange-900", text: "text-orange-700 dark:text-orange-300" },
    action: { bg: "bg-purple-100 dark:bg-purple-900", text: "text-purple-700 dark:text-purple-300" },
    internalQuery: { bg: "bg-blue-50 dark:bg-blue-950", text: "text-blue-600 dark:text-blue-400" },
    internalMutation: { bg: "bg-orange-50 dark:bg-orange-950", text: "text-orange-600 dark:text-orange-400" },
    internalAction: { bg: "bg-purple-50 dark:bg-purple-950", text: "text-purple-600 dark:text-purple-400" },
    httpAction: { bg: "bg-green-100 dark:bg-green-900", text: "text-green-700 dark:text-green-300" },
    helper: { bg: "bg-zinc-100 dark:bg-zinc-800", text: "text-zinc-600 dark:text-zinc-400" },
  };

  const style = colors[type] || colors.helper;

  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${style.bg} ${style.text}`}>
      {type}
    </span>
  );
}

// Connection list item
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
      className="flex w-full items-center gap-2 rounded-lg border border-zinc-200 bg-white p-3 text-left transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:hover:bg-zinc-700"
    >
      <div className="flex-1 min-w-0">
        <p className="truncate font-mono text-sm font-medium text-zinc-900 dark:text-zinc-100">
          {node.name}
        </p>
        <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
          {node.filePath.split("/").pop()}:{node.lineNumber}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-xs text-zinc-400 dark:text-zinc-500">
          {edgeType}
        </span>
        <TypeBadge type={node.type} />
      </div>
    </button>
  );
}

export function NodeDetails({ nodeId, projectId, onClose, onNavigateToNode }: NodeDetailsProps) {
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
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-900 dark:border-zinc-700 dark:border-t-zinc-100" />
      </div>
    );
  }

  if (!node) {
    return (
      <div className="p-4 text-center text-zinc-500 dark:text-zinc-400">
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
      <div className="flex items-start justify-between border-b border-zinc-200 p-4 dark:border-zinc-700">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="truncate font-mono text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              {node.name}
            </h2>
            <TypeBadge type={node.type} />
          </div>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            {node.filePath}:{node.lineNumber}
          </p>
        </div>
        <button
          onClick={onClose}
          className="ml-2 rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {/* Arguments & Return Type */}
        {(node.args || node.returns) && (
          <div className="border-b border-zinc-200 p-4 dark:border-zinc-700">
            <h3 className="mb-3 text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Signature
            </h3>
            <div className="space-y-2">
              {node.args && (
                <div>
                  <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    Arguments:
                  </span>
                  <pre className="mt-1 overflow-x-auto rounded bg-zinc-100 p-2 font-mono text-xs text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200">
                    {node.args}
                  </pre>
                </div>
              )}
              {node.returns && (
                <div>
                  <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    Returns:
                  </span>
                  <pre className="mt-1 overflow-x-auto rounded bg-zinc-100 p-2 font-mono text-xs text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200">
                    {node.returns}
                  </pre>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Code Preview */}
        <div className="border-b border-zinc-200 p-4 dark:border-zinc-700">
          <h3 className="mb-3 text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Source Code
          </h3>
          {snippet?.code ? (
            <div className="overflow-hidden rounded-lg">
              <SyntaxHighlighter
                language="typescript"
                style={oneDark}
                customStyle={{
                  margin: 0,
                  padding: "1rem",
                  fontSize: "0.75rem",
                  lineHeight: "1.5",
                  maxHeight: "300px",
                }}
                showLineNumbers
                wrapLines
              >
                {snippet.code}
              </SyntaxHighlighter>
            </div>
          ) : (
            <div className="rounded-lg bg-zinc-100 p-4 text-center text-sm text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
              {snippet === undefined ? "Loading..." : "No source code available"}
            </div>
          )}
        </div>

        {/* Incoming Connections (Callers) */}
        <div className="border-b border-zinc-200 p-4 dark:border-zinc-700">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-medium text-zinc-700 dark:text-zinc-300">
            <svg className="h-4 w-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
            </svg>
            Called By
            <span className="rounded-full bg-zinc-200 px-2 py-0.5 text-xs dark:bg-zinc-700">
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
            <p className="text-sm text-zinc-400 dark:text-zinc-500">
              No incoming calls
            </p>
          )}
        </div>

        {/* Outgoing Connections (Callees) */}
        <div className="p-4">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-medium text-zinc-700 dark:text-zinc-300">
            <svg className="h-4 w-4 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
            </svg>
            Calls
            <span className="rounded-full bg-zinc-200 px-2 py-0.5 text-xs dark:bg-zinc-700">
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
            <p className="text-sm text-zinc-400 dark:text-zinc-500">
              No outgoing calls
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
