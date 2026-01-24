"use client";

import { useParams, useRouter } from "next/navigation";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";
import Link from "next/link";

export default function ProjectPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.id as Id<"projects">;

  const project = useQuery(api.projects.get, { id: projectId });
  const nodes = useQuery(api.nodes.listByProject, { projectId });
  const edges = useQuery(api.edges.listByProject, { projectId });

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
              {project.status}
            </span>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="p-6">
        {project.status === "processing" ? (
          <div className="mx-auto max-w-md pt-20 text-center">
            <div className="mx-auto mb-6 h-12 w-12 animate-spin rounded-full border-4 border-zinc-200 border-t-blue-600 dark:border-zinc-700 dark:border-t-blue-400" />
            <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">
              Analyzing your backend...
            </h2>
            <p className="mt-2 text-zinc-600 dark:text-zinc-400">
              Parsing TypeScript files and building the function graph.
            </p>
            <p className="mt-4 text-sm text-zinc-500">
              Analysis engine coming in Phase 4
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
          <div className="mx-auto max-w-4xl">
            <div className="mb-6 rounded-lg border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                Analysis Complete
              </h2>
              <div className="mt-4 grid grid-cols-2 gap-4">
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
              </div>
            </div>

            {/* Placeholder for React Flow diagram */}
            <div className="rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex h-[500px] items-center justify-center text-zinc-500 dark:text-zinc-400">
                <div className="text-center">
                  <svg
                    className="mx-auto mb-4 h-12 w-12"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M4 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM14 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zM14 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z"
                    />
                  </svg>
                  <p className="font-medium">React Flow visualization</p>
                  <p className="text-sm">Coming in Phase 7</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
