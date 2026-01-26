"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";

export function ChatRoom({
  channelId,
  userId,
}: {
  channelId: string;
  userId: string;
}) {
  const messages = useQuery(api.messages.listByChannel, { channelId });
  const typingUsers = useQuery(api.messages.getTyping, { channelId });
  const sendMessage = useMutation(api.messages.send);
  const setTyping = useMutation(api.messages.setTyping);
  const addReaction = useMutation(api.messages.addReaction);
  const editMessage = useMutation(api.messages.edit);
  const deleteMessage = useMutation(api.messages.remove);

  if (!messages) {
    return <div>Loading messages...</div>;
  }

  const handleSend = (content: string) => {
    sendMessage({ channelId, authorId: userId, content });
  };

  return (
    <div className="chat-room">
      <div className="messages">
        {messages.map((msg) => (
          <div key={msg._id} className="message">
            <strong>{msg.authorName}</strong>
            <p>{msg.content}</p>
            {msg.edited && <span className="edited">(edited)</span>}
            <div className="reactions">
              {msg.reactions.map((r) => (
                <span key={r._id}>{r.emoji}</span>
              ))}
            </div>
          </div>
        ))}
      </div>
      {typingUsers && typingUsers.length > 0 && (
        <p className="typing">{typingUsers.join(", ")} typing...</p>
      )}
      <input
        type="text"
        placeholder="Type a message..."
        onFocus={() => setTyping({ channelId, userId })}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            handleSend(e.currentTarget.value);
            e.currentTarget.value = "";
          }
        }}
      />
    </div>
  );
}
