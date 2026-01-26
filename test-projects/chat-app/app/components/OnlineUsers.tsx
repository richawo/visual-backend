"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";

export function OnlineUsers({ currentUserId }: { currentUserId: string }) {
  const onlineUsers = useQuery(api.users.listOnline);
  const updatePresence = useMutation(api.users.updatePresence);

  if (!onlineUsers) {
    return <div>Loading...</div>;
  }

  return (
    <div className="online-users">
      <h3>Online ({onlineUsers.length})</h3>
      {onlineUsers.map((user) => (
        <div key={user._id} className="user-status">
          <span
            className={`status-dot ${user.status}`}
          />
          <span>{user.name}</span>
        </div>
      ))}
      <button
        onClick={() =>
          updatePresence({ userId: currentUserId, status: "away" })
        }
      >
        Set Away
      </button>
    </div>
  );
}
