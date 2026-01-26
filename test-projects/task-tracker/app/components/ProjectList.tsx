"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";

export function ProjectList({ workspaceId }: { workspaceId: string }) {
  const projects = useQuery(api.projects.listByWorkspace, { workspaceId });
  const createProject = useMutation(api.projects.create);
  const archiveProject = useMutation(api.projects.archive);

  if (!projects) {
    return <div>Loading projects...</div>;
  }

  return (
    <div className="project-list">
      <h2>Projects</h2>
      <button
        onClick={() =>
          createProject({
            name: "New Project",
            color: "#3B82F6",
            workspaceId,
          })
        }
      >
        Create Project
      </button>
      {projects.map((project) => (
        <div key={project._id} className="project-card">
          <div
            className="project-color"
            style={{ backgroundColor: project.color }}
          />
          <h3>{project.name}</h3>
          <p>{project.description}</p>
          <div className="progress">
            <span>
              {project.completedTasks}/{project.totalTasks} tasks
            </span>
            <div className="progress-bar">
              <div
                className="progress-fill"
                style={{ width: `${project.progress}%` }}
              />
            </div>
          </div>
          <button onClick={() => archiveProject({ id: project._id })}>
            Archive
          </button>
        </div>
      ))}
    </div>
  );
}
