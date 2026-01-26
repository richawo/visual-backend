"use client";

import { useRef } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { UploadZone } from "@/components/upload/UploadZone";
import { AuroraBackground } from "@/components/background/AuroraBackground";
import { RecentProjectsToasts } from "@/components/projects/RecentProjectsToasts";
import { Typewriter } from "@/components/ui/Typewriter";
import { FlowArrow } from "@/components/ui/FlowArrow";
import { Id } from "../../convex/_generated/dataModel";

export default function Home() {
  const projects = useQuery(api.projects.list);
  const deleteProject = useMutation(api.projects.remove);
  const uploadZoneRef = useRef<HTMLDivElement>(null);
  const toastsRef = useRef<HTMLDivElement>(null);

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

  // Only show the arrow when there are projects to connect to
  const showArrow = projects && projects.length > 0;

  return (
    <div className="relative min-h-screen overflow-hidden">
      <AuroraBackground />

      <main className="relative flex min-h-screen flex-col items-center justify-center px-6">
        <div className="w-full max-w-2xl text-center">
          <h1 className="text-5xl font-bold tracking-tight text-white sm:text-6xl">
            Visual Backend
          </h1>
          <p className="mt-4 text-lg text-zinc-300 font-medium drop-shadow-sm">
            <Typewriter
              prefix="Upload your app to"
              phrases={[
                "visualize your backend",
                "see behind the scenes",
                "view under the hood",
                "make things clearer",
                "understand your code",
                "map your functions",
                "connect the dots",
              ]}
              typingSpeed={70}
              deletingSpeed={40}
              pauseDuration={2500}
            />
          </p>

          <div ref={uploadZoneRef} className="mt-10">
            <UploadZone variant="centered" />
          </div>
        </div>
      </main>

      <RecentProjectsToasts
        projects={projects}
        onDelete={handleDelete}
        containerRef={toastsRef}
      />

      {showArrow && (
        <FlowArrow
          sourceRef={uploadZoneRef}
          targetRef={toastsRef}
          animated
        />
      )}
    </div>
  );
}
