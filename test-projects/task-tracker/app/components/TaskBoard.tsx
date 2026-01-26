"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";

export function TaskBoard({
  projectId,
  memberId,
}: {
  projectId: string;
  memberId: string;
}) {
  const tasks = useQuery(api.tasks.listByProject, { projectId });
  const updateStatus = useMutation(api.tasks.updateStatus);
  const createTask = useMutation(api.tasks.create);
  const assignTask = useMutation(api.tasks.assign);

  if (!tasks) {
    return <div>Loading tasks...</div>;
  }

  const columns = ["backlog", "todo", "in_progress", "review", "done"];

  return (
    <div className="task-board">
      {columns.map((status) => (
        <div key={status} className="column">
          <h3>{status.replace("_", " ")}</h3>
          {tasks
            .filter((t) => t.status === status)
            .map((task) => (
              <div key={task._id} className="task-card">
                <h4>{task.title}</h4>
                <p className={`priority-${task.priority}`}>{task.priority}</p>
                {task.assignee && <span>{task.assignee.name}</span>}
                <div className="task-actions">
                  <button
                    onClick={() =>
                      updateStatus({
                        id: task._id,
                        status: "in_progress",
                        memberId,
                      })
                    }
                  >
                    Start
                  </button>
                </div>
              </div>
            ))}
        </div>
      ))}
      <button
        onClick={() =>
          createTask({
            title: "New Task",
            projectId,
            reporterId: memberId,
            priority: "medium",
          })
        }
      >
        Add Task
      </button>
    </div>
  );
}
