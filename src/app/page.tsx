"use client";

import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";

export default function Home() {
  const projects = useQuery(api.projects.list);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <div className="mx-auto max-w-4xl px-6 py-16">
        <header className="mb-12">
          <h1 className="text-4xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Visual Backend
          </h1>
          <p className="mt-2 text-lg text-zinc-600 dark:text-zinc-400">
            Visualize your Convex backend functions and relationships
          </p>
        </header>

        <section className="mb-12">
          <div className="rounded-xl border-2 border-dashed border-zinc-300 bg-white p-12 text-center dark:border-zinc-700 dark:bg-zinc-900">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800">
              <svg
                className="h-6 w-6 text-zinc-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
              Upload your project
            </h3>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              Drag and drop a zip file or folder containing your Convex backend
            </p>
            <p className="mt-4 text-xs text-zinc-400 dark:text-zinc-500">
              Upload component coming in Phase 3
            </p>
          </div>
        </section>

        <section>
          <h2 className="mb-4 text-xl font-semibold text-zinc-900 dark:text-zinc-50">
            Recent Projects
          </h2>
          {projects === undefined ? (
            <p className="text-zinc-500">Loading...</p>
          ) : projects.length === 0 ? (
            <p className="text-zinc-500 dark:text-zinc-400">
              No projects yet. Upload one to get started.
            </p>
          ) : (
            <ul className="space-y-2">
              {projects.map((project) => (
                <li
                  key={project._id}
                  className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-zinc-900 dark:text-zinc-50">
                      {project.name}
                    </span>
                    <span
                      className={`rounded-full px-2 py-1 text-xs ${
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
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
