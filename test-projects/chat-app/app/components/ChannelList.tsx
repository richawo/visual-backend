"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";

export function ChannelList({ userId }: { userId: string }) {
  const channels = useQuery(api.channels.listForUser, { userId });
  const createChannel = useMutation(api.channels.create);
  const leaveChannel = useMutation(api.channels.leave);

  if (!channels) {
    return <div>Loading channels...</div>;
  }

  return (
    <div className="channel-list">
      <h2>Channels</h2>
      <button
        onClick={() =>
          createChannel({
            name: "New Channel",
            type: "public",
            createdBy: userId,
          })
        }
      >
        Create Channel
      </button>
      {channels.map((channel) => (
        <div key={channel._id} className="channel-item">
          <span># {channel.name}</span>
          <button onClick={() => leaveChannel({ channelId: channel._id, userId })}>
            Leave
          </button>
        </div>
      ))}
    </div>
  );
}
