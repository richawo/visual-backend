"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";

export function TaskDetail({
  taskId,
  memberId,
}: {
  taskId: string;
  memberId: string;
}) {
  const task = useQuery(api.tasks.getWithDetails, { id: taskId });
  const addComment = useMutation(api.tasks.addComment);
  const updatePriority = useMutation(api.tasks.updatePriority);
  const updateStatus = useMutation(api.tasks.updateStatus);

  if (!task) {
    return <div>Loading task...</div>;
  }

  return (
    <div className="task-detail">
      <h2>{task.title}</h2>
      <p>{task.description}</p>
      <div className="task-meta">
        <span>Status: {task.status}</span>
        <span>Priority: {task.priority}</span>
        <span>Assignee: {task.assignee?.name ?? "Unassigned"}</span>
        <span>Reporter: {task.reporter?.name}</span>
      </div>

      <div className="comments">
        <h3>Comments ({task.comments.length})</h3>
        {task.comments.map((comment) => (
          <div key={comment._id} className="comment">
            <strong>{comment.authorName}</strong>
            <p>{comment.content}</p>
          </div>
        ))}
        <button
          onClick={() =>
            addComment({
              taskId: task._id,
              authorId: memberId,
              content: "New comment",
            })
          }
        >
          Add Comment
        </button>
      </div>

      <div className="activity-log">
        <h3>Activity</h3>
        {task.activity.map((entry) => (
          <div key={entry._id} className="activity-entry">
            <span>{entry.memberName}</span>
            <span>{entry.action}</span>
            <span>{entry.details}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
