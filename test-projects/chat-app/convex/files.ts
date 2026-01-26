import { v } from "convex/values";
import { action } from "./_generated/server";
import { api } from "./_generated/api";

// Action: Upload a file and send as message
export const uploadAndSend = action({
  args: {
    channelId: v.id("channels"),
    authorId: v.id("users"),
    fileName: v.string(),
    fileUrl: v.string(),
  },
  handler: async (ctx, args) => {
    // Determine file type
    const ext = args.fileName.split(".").pop()?.toLowerCase();
    const imageExts = ["png", "jpg", "jpeg", "gif", "webp"];
    const type = imageExts.includes(ext ?? "") ? "image" : "file";

    // Send message with attachment
    const messageId = await ctx.runMutation(api.messages.send, {
      channelId: args.channelId,
      authorId: args.authorId,
      content: type === "image" ? `Shared an image: ${args.fileName}` : `Shared a file: ${args.fileName}`,
      type: type as "image" | "file",
      attachmentUrl: args.fileUrl,
      attachmentName: args.fileName,
    });

    return { messageId, type };
  },
});

// Action: Generate a shareable link for a channel
export const generateInviteLink = action({
  args: { channelId: v.id("channels") },
  handler: async (ctx, args) => {
    const channel = await ctx.runQuery(api.channels.getWithMembers, {
      id: args.channelId,
    });

    if (!channel) throw new Error("Channel not found");

    // Simulated link generation
    const inviteCode = `inv_${Date.now().toString(36)}`;
    return {
      link: `https://chat.example.com/invite/${inviteCode}`,
      channelName: channel.name,
    };
  },
});
