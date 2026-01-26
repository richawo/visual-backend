"use client";

import { useState } from "react";
import type { Id } from "../../../convex/_generated/dataModel";

interface DownloadModifiedButtonProps {
  projectId: Id<"projects">;
  projectName: string;
}

export function DownloadModifiedButton({ projectId, projectName }: DownloadModifiedButtonProps) {
  const [isProcessing, setIsProcessing] = useState(false);

  const filesKey = `project-files-${projectId}`;
  const analysisKey = `project-analysis-${projectId}`;

  const handleDownload = async () => {
    setIsProcessing(true);

    try {
      const filesJson = sessionStorage.getItem(filesKey);
      const analysisJson = sessionStorage.getItem(analysisKey);

      if (!filesJson) {
        alert("Source files are no longer available. Please re-upload the project to use this feature.");
        return;
      }

      const files: Array<{ path: string; content: string }> = JSON.parse(filesJson);
      const analysis = analysisJson ? JSON.parse(analysisJson) : null;

      // Dynamic import to keep bundle small
      const { modifyFrontendFiles } = await import("@/lib/codegen/frontend-modifier");
      const JSZip = (await import("jszip")).default;

      const componentCalls = analysis?.componentCalls || [];
      const nodeIdMap: Record<string, string> = {};

      // Try to get stored nodeIdMap
      const nodeIdMapJson = sessionStorage.getItem(`project-nodeIdMap-${projectId}`);
      if (nodeIdMapJson) {
        const stored = JSON.parse(nodeIdMapJson);
        Object.assign(nodeIdMap, stored);
      }

      const modifiedFiles = modifyFrontendFiles(files, {
        componentCalls,
        projectId: projectId as string,
        visualizerBaseUrl: window.location.origin,
        nodeIdMap,
      });

      // Package as ZIP
      const zip = new JSZip();
      for (const file of modifiedFiles) {
        zip.file(file.path, file.content);
      }

      const blob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${projectName}-modified.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Failed to generate modified code:", error);
      alert("Failed to generate modified code. See console for details.");
    } finally {
      setIsProcessing(false);
    }
  };

  // Check if files are available
  const hasFiles = typeof window !== "undefined" && sessionStorage.getItem(filesKey) !== null;

  return (
    <button
      onClick={handleDownload}
      disabled={!hasFiles || isProcessing}
      className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
        hasFiles && !isProcessing
          ? "bg-violet-500/20 text-violet-300 hover:bg-violet-500/30"
          : "bg-zinc-800/50 text-zinc-600 cursor-not-allowed"
      }`}
      title={hasFiles ? "Download frontend code with dev overlay" : "Source files unavailable — re-upload to use this feature"}
    >
      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
      </svg>
      {isProcessing ? "Processing..." : "Download Modified Code"}
    </button>
  );
}
