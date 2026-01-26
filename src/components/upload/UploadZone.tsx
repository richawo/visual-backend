"use client";

import { useState, useCallback, useRef } from "react";
import { useMutation } from "convex/react";
import { useRouter } from "next/navigation";
import JSZip from "jszip";
import { api } from "../../../convex/_generated/api";

type UploadStatus = "idle" | "reading" | "validating" | "uploading" | "error";

interface FileEntry {
  path: string;
  content: string;
}

interface UploadZoneProps {
  variant?: "default" | "centered";
}

export function UploadZone({ variant = "default" }: UploadZoneProps) {
  const router = useRouter();
  const [status, setStatus] = useState<UploadStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const createProject = useMutation(api.projects.create);

  const processFiles = useCallback(
    async (files: FileEntry[], projectName: string) => {
      // Validate that convex/ folder exists
      const convexFiles = files.filter(
        (f) =>
          f.path.includes("/convex/") || f.path.startsWith("convex/")
      );

      if (convexFiles.length === 0) {
        throw new Error(
          "No convex/ folder found. Please upload a project with a Convex backend."
        );
      }

      // Filter to only TypeScript files in convex folder (for validation)
      const convexTsFiles = convexFiles.filter(
        (f) =>
          (f.path.endsWith(".ts") || f.path.endsWith(".tsx")) &&
          !f.path.includes("_generated")
      );

      if (convexTsFiles.length === 0) {
        throw new Error(
          "No TypeScript files found in convex/ folder (excluding _generated)."
        );
      }

      // Get ALL TypeScript files (including frontend) for analysis
      // The frontend parser will find React components with Convex hooks
      const allTsFiles = files.filter(
        (f) =>
          (f.path.endsWith(".ts") || f.path.endsWith(".tsx")) &&
          !f.path.includes("_generated") &&
          !f.path.includes("node_modules")
      );

      setStatus("uploading");

      // Create project in Convex
      const projectId = await createProject({ name: projectName });

      // Store files in sessionStorage for the analysis phase
      // (In production, you'd upload to Convex file storage)
      sessionStorage.setItem(
        `project-files-${projectId}`,
        JSON.stringify(allTsFiles)
      );

      return projectId;
    },
    [createProject]
  );

  const handleZipFile = useCallback(
    async (file: File) => {
      setStatus("reading");
      setError(null);

      try {
        const zip = await JSZip.loadAsync(file);
        const files: FileEntry[] = [];

        // Extract all files
        const promises: Promise<void>[] = [];
        zip.forEach((relativePath, zipEntry) => {
          if (!zipEntry.dir) {
            promises.push(
              zipEntry.async("string").then((content) => {
                files.push({ path: relativePath, content });
              })
            );
          }
        });

        await Promise.all(promises);

        setStatus("validating");

        // Get project name from zip filename
        const projectName = file.name.replace(/\.zip$/i, "");

        const projectId = await processFiles(files, projectName);
        router.push(`/project/${projectId}`);
      } catch (err) {
        setStatus("error");
        setError(err instanceof Error ? err.message : "Failed to process file");
      }
    },
    [processFiles, router]
  );

  const handleFolderUpload = useCallback(
    async (fileList: FileList) => {
      setStatus("reading");
      setError(null);

      try {
        const files: FileEntry[] = [];

        // Read all files from the folder
        const readPromises: Promise<void>[] = [];

        for (let i = 0; i < fileList.length; i++) {
          const file = fileList[i];
          // webkitRelativePath gives us the relative path including folder name
          const path = (file as File & { webkitRelativePath?: string })
            .webkitRelativePath || file.name;

          // Only read text files we care about
          if (path.endsWith(".ts") || path.endsWith(".tsx")) {
            readPromises.push(
              file.text().then((content) => {
                files.push({ path, content });
              })
            );
          }
        }

        await Promise.all(readPromises);

        setStatus("validating");

        // Get project name from the root folder
        const firstPath = files[0]?.path || "unknown";
        const projectName = firstPath.split("/")[0] || "Uploaded Project";

        const projectId = await processFiles(files, projectName);
        router.push(`/project/${projectId}`);
      } catch (err) {
        setStatus("error");
        setError(err instanceof Error ? err.message : "Failed to process folder");
      }
    },
    [processFiles, router]
  );

  const handleDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);

      const items = e.dataTransfer.items;
      const files = e.dataTransfer.files;

      // Check if it's a zip file
      if (files.length === 1 && files[0].name.endsWith(".zip")) {
        await handleZipFile(files[0]);
        return;
      }

      // Check for folder (via items API)
      if (items.length > 0) {
        const fileList: File[] = [];
        const readEntries = async (entry: FileSystemDirectoryEntry | FileSystemFileEntry, path = "") => {
          if (entry.isFile) {
            const fileEntry = entry as FileSystemFileEntry;
            return new Promise<void>((resolve) => {
              fileEntry.file((file) => {
                // Add relative path
                Object.defineProperty(file, "webkitRelativePath", {
                  value: path + file.name,
                });
                fileList.push(file);
                resolve();
              });
            });
          } else if (entry.isDirectory) {
            const dirEntry = entry as FileSystemDirectoryEntry;
            const reader = dirEntry.createReader();
            return new Promise<void>((resolve) => {
              reader.readEntries(async (entries) => {
                for (const e of entries) {
                  await readEntries(e as FileSystemDirectoryEntry | FileSystemFileEntry, path + entry.name + "/");
                }
                resolve();
              });
            });
          }
        };

        for (let i = 0; i < items.length; i++) {
          const entry = items[i].webkitGetAsEntry?.();
          if (entry) {
            await readEntries(entry as FileSystemDirectoryEntry | FileSystemFileEntry);
          }
        }

        if (fileList.length > 0) {
          const dataTransfer = new DataTransfer();
          fileList.forEach((f) => dataTransfer.items.add(f));
          await handleFolderUpload(dataTransfer.files);
          return;
        }
      }

      setError("Please upload a .zip file or drag a folder");
    },
    [handleZipFile, handleFolderUpload]
  );

  const handleFileSelect = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (!files || files.length === 0) return;

      // Check if it's a zip or folder
      if (files.length === 1 && files[0].name.endsWith(".zip")) {
        await handleZipFile(files[0]);
      } else {
        await handleFolderUpload(files);
      }
    },
    [handleZipFile, handleFolderUpload]
  );

  const statusMessages: Record<UploadStatus, string> = {
    idle: "Drag and drop a zip file or folder containing your Convex backend",
    reading: "Reading files...",
    validating: "Validating project structure...",
    uploading: "Creating project...",
    error: error || "An error occurred",
  };

  // Centered variant (dark glassmorphic styling)
  if (variant === "centered") {
    return (
      <div
        className={`glass-dark rounded-xl border-2 border-dashed p-10 text-center transition-all duration-200 ${
          isDragging
            ? "border-violet-400 bg-violet-500/10"
            : status === "error"
              ? "border-red-500/50 bg-red-500/10"
              : "border-zinc-600/50 hover:border-zinc-500/50"
        }`}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
      >
        <div
          className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full transition-all duration-300 ${
            status === "error"
              ? "bg-red-500/20"
              : isDragging
                ? "bg-violet-500/30 ring-2 ring-violet-400/50"
                : "bg-violet-500/10 ring-1 ring-violet-400/20"
          }`}
        >
          {status === "reading" || status === "validating" || status === "uploading" ? (
            <svg
              className="h-6 w-6 animate-spin text-violet-400"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
          ) : status === "error" ? (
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
          ) : (
            <svg
              className={`h-6 w-6 transition-all duration-300 ${
                isDragging
                  ? "text-violet-400 upload-icon-glow-active scale-110"
                  : "text-violet-400/70 upload-icon-glow"
              }`}
              fill="none"
              viewBox="0 0 24 24"
            >
              {/* Circle */}
              <path
                d="M22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12Z"
                stroke="currentColor"
                strokeWidth={2}
                strokeOpacity={0.5}
              />
              {/* Arrow */}
              <g className="animate-upload-float">
                <path
                  d="M16 12L12 8M12 8L8 12M12 8V16"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            </svg>
          )}
        </div>

        <h3
          className={`text-lg font-semibold ${
            status === "error"
              ? "text-red-300"
              : "text-zinc-100"
          }`}
        >
          {status === "idle" ? "Upload your project" : statusMessages[status]}
        </h3>

        {status === "idle" && (
          <p className="mt-1 text-sm text-zinc-400">
            {statusMessages[status]}
          </p>
        )}

        {status === "error" && (
          <button
            onClick={() => {
              setStatus("idle");
              setError(null);
            }}
            className="cursor-pointer mt-4 text-sm text-red-400 underline hover:text-red-300"
          >
            Try again
          </button>
        )}

        {status === "idle" && (
          <div className="mt-6 flex flex-col items-center gap-3">
            <input
              ref={fileInputRef}
              type="file"
              accept=".zip"
              onChange={handleFileSelect}
              className="hidden"
            />
            <input
              type="file"
              // @ts-expect-error webkitdirectory is not in types
              webkitdirectory=""
              onChange={handleFileSelect}
              className="hidden"
              id="folder-input"
            />

            <div className="flex gap-3">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="cursor-pointer rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-violet-500"
              >
                Select Zip File
              </button>
              <button
                onClick={() => document.getElementById("folder-input")?.click()}
                className="cursor-pointer rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-zinc-100 transition-colors hover:bg-zinc-800"
              >
                Select Folder
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Default variant (original light/dark styling)
  return (
    <div
      className={`rounded-xl border-2 border-dashed p-12 text-center transition-colors ${
        isDragging
          ? "border-blue-500 bg-blue-50 dark:border-blue-400 dark:bg-blue-950"
          : status === "error"
            ? "border-red-300 bg-red-50 dark:border-red-700 dark:bg-red-950"
            : "border-zinc-300 bg-white dark:border-zinc-700 dark:bg-zinc-900"
      } ${status === "idle" ? "cursor-pointer" : ""}`}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
    >
      <div
        className={`mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full ${
          status === "error"
            ? "bg-red-100 dark:bg-red-900"
            : isDragging
              ? "bg-blue-100 dark:bg-blue-900"
              : "bg-zinc-100 dark:bg-zinc-800"
        }`}
      >
        {status === "reading" || status === "validating" || status === "uploading" ? (
          <svg
            className="h-6 w-6 animate-spin text-blue-500"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        ) : status === "error" ? (
          <svg
            className="h-6 w-6 text-red-500"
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
        ) : (
          <svg
            className={`h-6 w-6 transition-all duration-300 ${
              isDragging
                ? "text-blue-500 scale-110"
                : "text-zinc-500"
            }`}
            fill="none"
            viewBox="0 0 24 24"
          >
            {/* Circle */}
            <path
              d="M22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12Z"
              stroke="currentColor"
              strokeWidth={2}
              strokeOpacity={0.5}
            />
            {/* Arrow */}
            <g className="animate-upload-float">
              <path
                d="M16 12L12 8M12 8L8 12M12 8V16"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          </svg>
        )}
      </div>

      <h3
        className={`text-lg font-semibold ${
          status === "error"
            ? "text-red-700 dark:text-red-300"
            : "text-zinc-900 dark:text-zinc-50"
        }`}
      >
        {status === "idle" ? "Upload your project" : statusMessages[status]}
      </h3>

      {status === "idle" && (
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          {statusMessages[status]}
        </p>
      )}

      {status === "error" && (
        <button
          onClick={() => {
            setStatus("idle");
            setError(null);
          }}
          className="cursor-pointer mt-4 text-sm text-red-600 underline hover:text-red-700 dark:text-red-400"
        >
          Try again
        </button>
      )}

      {status === "idle" && (
        <div className="mt-6 flex flex-col items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept=".zip"
            onChange={handleFileSelect}
            className="hidden"
          />
          <input
            type="file"
            // @ts-expect-error webkitdirectory is not in types
            webkitdirectory=""
            onChange={handleFileSelect}
            className="hidden"
            id="folder-input"
          />

          <div className="flex gap-3">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="cursor-pointer rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
            >
              Select Zip File
            </button>
            <button
              onClick={() => document.getElementById("folder-input")?.click()}
              className="cursor-pointer rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Select Folder
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
