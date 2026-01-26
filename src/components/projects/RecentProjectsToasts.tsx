"use client";

import { useEffect, useState, RefObject } from "react";
import { Id } from "../../../convex/_generated/dataModel";
import { TransitionLink } from "@/components/ui/TransitionLink";

interface Project {
  _id: Id<"projects">;
  name: string;
  status: "pending" | "processing" | "ready" | "error";
  uploadedAt: number;
  fileCount?: number;
}

interface RecentProjectsToastsProps {
  projects: Project[] | undefined;
  onDelete: (e: React.MouseEvent, projectId: Id<"projects">) => void;
  containerRef?: RefObject<HTMLDivElement | null>;
}

export function RecentProjectsToasts({ projects, onDelete, containerRef }: RecentProjectsToastsProps) {
  const [loadingTooLong, setLoadingTooLong] = useState(false);

  useEffect(() => {
    if (projects !== undefined) {
      setLoadingTooLong(false);
      return;
    }

    const timer = setTimeout(() => {
      setLoadingTooLong(true);
    }, 5000);

    return () => clearTimeout(timer);
  }, [projects]);

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (projects === undefined) {
    if (loadingTooLong) {
      return (
        <div className="fixed bottom-6 right-6 z-50">
          <div className="glass-dark rounded-xl p-4 max-w-xs">
            <div className="flex items-start gap-3 text-zinc-400">
              <svg className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <div>
                <p className="text-sm text-zinc-300 font-medium">Connection issue</p>
                <p className="text-xs mt-1">Run <code className="bg-zinc-800 px-1.5 py-0.5 rounded text-violet-300">npx convex dev</code> in a terminal</p>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="fixed bottom-6 right-6 z-50">
        <div className="glass-dark rounded-xl p-4">
          <div className="flex items-center gap-2 text-zinc-400">
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-600 border-t-zinc-300" />
            <span className="text-sm">Loading projects...</span>
          </div>
        </div>
      </div>
    );
  }

  if (projects.length === 0) {
    return null;
  }

  const displayedProjects = projects.slice(0, 3);
  const remainingCount = projects.length - 3;

  return (
    <div
      ref={containerRef}
      className="fixed bottom-6 right-6 z-50 flex max-h-[calc(100vh-6rem)] flex-col gap-3"
    >
      <div className="flex flex-col gap-3">
        {displayedProjects.map((project) => (
          <TransitionLink
            key={project._id}
            href={`/project/${project._id}`}
            className="group glass-dark flex items-center justify-between rounded-xl p-4 transition-all duration-200 hover:scale-[1.01] hover:bg-zinc-800/70 hover:shadow-lg hover:shadow-violet-500/10"
          >
            <div className="flex items-center gap-3">
              {/* Status indicator */}
              <div
                className={`h-2.5 w-2.5 rounded-full ${
                  project.status === "ready"
                    ? "bg-green-500"
                    : project.status === "processing"
                      ? "animate-pulse bg-yellow-500"
                      : project.status === "error"
                        ? "bg-red-500"
                        : "bg-zinc-500"
                }`}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-zinc-100">
                  {project.name}
                </p>
                <p className="text-xs text-zinc-400">
                  {formatDate(project.uploadedAt)}
                  {project.fileCount && ` · ${project.fileCount} files`}
                </p>
              </div>
            </div>

            {/* Delete button */}
            <button
              onClick={(e) => onDelete(e, project._id)}
              className="cursor-pointer ml-2 rounded-lg p-1.5 text-zinc-500 opacity-0 transition-all hover:bg-zinc-700 hover:text-red-400 group-hover:opacity-100"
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
          </TransitionLink>
        ))}
      </div>

      {/* "+X more projects" link */}
      {remainingCount > 0 && (
        <TransitionLink
          href="/projects"
          className="glass-dark rounded-xl p-3 text-center text-sm text-zinc-400 transition-all duration-200 hover:scale-[1.01] hover:bg-zinc-800/70 hover:text-violet-300 hover:shadow-lg hover:shadow-violet-500/10"
        >
          +{remainingCount} more project{remainingCount > 1 ? "s" : ""}
        </TransitionLink>
      )}
    </div>
  );
}
