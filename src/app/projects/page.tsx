"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { AuroraBackground } from "@/components/background/AuroraBackground";
import Link from "next/link";
import { Id } from "../../../convex/_generated/dataModel";

export default function ProjectsPage() {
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
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="relative min-h-screen overflow-hidden">
      <AuroraBackground />

      <main className="relative z-10 mx-auto max-w-4xl px-6 py-16">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <Link
              href="/"
              className="mb-4 inline-flex items-center gap-2 text-sm text-zinc-400 transition-colors hover:text-violet-300"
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
              Back to Home
            </Link>
            <h1 className="text-3xl font-bold tracking-tight text-white">
              All Projects
            </h1>
            <p className="mt-2 text-zinc-400">
              {projects?.length ?? 0} project{projects?.length !== 1 ? "s" : ""}
            </p>
          </div>
        </div>

        {/* Projects list */}
        {projects === undefined ? (
          <div className="glass-dark flex items-center justify-center gap-3 rounded-xl p-8">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-zinc-600 border-t-zinc-300" />
            <span className="text-zinc-400">Loading projects...</span>
          </div>
        ) : projects.length === 0 ? (
          <div className="glass-dark rounded-xl p-8 text-center">
            <p className="text-zinc-400">No projects yet.</p>
            <Link
              href="/"
              className="mt-4 inline-block text-violet-400 transition-colors hover:text-violet-300"
            >
              Upload your first project
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {projects.map((project) => (
              <Link
                key={project._id}
                href={`/project/${project._id}`}
                className="group glass-dark flex items-center justify-between rounded-xl p-5 transition-all duration-200 hover:-translate-x-1 hover:bg-zinc-800/70 hover:shadow-lg hover:shadow-violet-500/10"
              >
                <div className="flex items-center gap-4">
                  {/* Status indicator */}
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                      project.status === "ready"
                        ? "bg-green-500/20"
                        : project.status === "processing"
                          ? "bg-yellow-500/20"
                          : project.status === "error"
                            ? "bg-red-500/20"
                            : "bg-zinc-500/20"
                    }`}
                  >
                    {project.status === "processing" ? (
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-yellow-400/30 border-t-yellow-400" />
                    ) : project.status === "ready" ? (
                      <svg
                        className="h-5 w-5 text-green-400"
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
                    ) : project.status === "error" ? (
                      <svg
                        className="h-5 w-5 text-red-400"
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
                    ) : (
                      <div className="h-2 w-2 rounded-full bg-zinc-500" />
                    )}
                  </div>

                  <div>
                    <p className="font-medium text-zinc-100">{project.name}</p>
                    <p className="text-sm text-zinc-400">
                      {formatDate(project.uploadedAt)}
                      {project.fileCount && ` · ${project.fileCount} files`}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {/* Status badge */}
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                      project.status === "ready"
                        ? "bg-green-500/20 text-green-300"
                        : project.status === "processing"
                          ? "bg-yellow-500/20 text-yellow-300"
                          : project.status === "error"
                            ? "bg-red-500/20 text-red-300"
                            : "bg-zinc-500/20 text-zinc-400"
                    }`}
                  >
                    {project.status}
                  </span>

                  {/* Delete button */}
                  <button
                    onClick={(e) => handleDelete(e, project._id)}
                    className="rounded-lg p-2 text-zinc-500 opacity-0 transition-all hover:bg-zinc-700 hover:text-red-400 group-hover:opacity-100"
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
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
