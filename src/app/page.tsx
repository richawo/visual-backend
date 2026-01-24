"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { UploadZone } from "@/components/upload/UploadZone";
import Link from "next/link";
import { Id } from "../../convex/_generated/dataModel";

export default function Home() {
  const projects = useQuery(api.projects.list);
  const deleteProject = useMutation(api.projects.remove);

  const handleDelete = async (
    e: React.MouseEvent,
    projectId: Id<"projects">
  ) => {
    e.preventDefault();
    e.stopPropagation();
    if (confirm("Are you sure you want to delete this project?")) {
      await deleteProject({ id: projectId });
    }
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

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
          <UploadZone />
        </section>

        <section>
          <h2 className="mb-4 text-xl font-semibold text-zinc-900 dark:text-zinc-50">
            Recent Projects
          </h2>
          {projects === undefined ? (
            <div className="flex items-center gap-2 text-zinc-500">
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-600" />
              Loading...
            </div>
          ) : projects.length === 0 ? (
            <p className="text-zinc-500 dark:text-zinc-400">
              No projects yet. Upload one to get started.
            </p>
          ) : (
            <ul className="space-y-2">
              {projects.map((project) => (
                <li key={project._id}>
                  <Link
                    href={`/project/${project._id}`}
                    className="group flex items-center justify-between rounded-lg border border-zinc-200 bg-white p-4 transition-colors hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700 dark:hover:bg-zinc-800"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                          project.status === "ready"
                            ? "bg-green-100 dark:bg-green-900"
                            : project.status === "processing"
                              ? "bg-yellow-100 dark:bg-yellow-900"
                              : "bg-red-100 dark:bg-red-900"
                        }`}
                      >
                        {project.status === "processing" ? (
                          <div className="h-4 w-4 animate-spin rounded-full border-2 border-yellow-300 border-t-yellow-600" />
                        ) : project.status === "ready" ? (
                          <svg
                            className="h-5 w-5 text-green-600 dark:text-green-400"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M5 13l4 4L19 7"
                            />
                          </svg>
                        ) : (
                          <svg
                            className="h-5 w-5 text-red-600 dark:text-red-400"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M6 18L18 6M6 6l12 12"
                            />
                          </svg>
                        )}
                      </div>
                      <div>
                        <span className="font-medium text-zinc-900 dark:text-zinc-50">
                          {project.name}
                        </span>
                        <p className="text-sm text-zinc-500 dark:text-zinc-400">
                          {formatDate(project.uploadedAt)}
                          {project.fileCount && ` · ${project.fileCount} files`}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span
                        className={`rounded-full px-2 py-1 text-xs font-medium ${
                          project.status === "ready"
                            ? "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300"
                            : project.status === "processing"
                              ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300"
                              : "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300"
                        }`}
                      >
                        {project.status}
                      </span>
                      <button
                        onClick={(e) => handleDelete(e, project._id)}
                        className="rounded p-1 text-zinc-400 opacity-0 transition-opacity hover:bg-zinc-100 hover:text-red-600 group-hover:opacity-100 dark:hover:bg-zinc-700 dark:hover:text-red-400"
                        title="Delete project"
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
                            d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                          />
                        </svg>
                      </button>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
