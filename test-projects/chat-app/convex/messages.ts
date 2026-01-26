import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { internal } from "./_generated/api";

// Query: Get messages for a channel (paginated)
export const listByChannel = query({
  args: {
    channelId: v.id("channels"),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const messages = await ctx.db
      .query("messages")
      .withIndex("by_channel", (q) => q.eq("channelId", args.channelId))
      .order("desc")
      .take(args.limit ?? 50);

    // Enrich with author data and reactions
    const enriched = await Promise.all(
      messages.map(async (msg) => {
        const author = await ctx.db.get(msg.authorId);
        const reactions = await ctx.db
          .query("reactions")
          .withIndex("by_message", (q) => q.eq("messageId", msg._id))
          .collect();

        return {
          ...msg,
          authorName: author?.name ?? "Unknown",
          authorAvatar: author?.avatarUrl,
          reactions,
        };
      })
    );

    return enriched.reverse();
  },
});

// Query: Search messages in a channel
export const search = query({
  args: {
    channelId: v.id("channels"),
    term: v.string(),
  },
  handler: async (ctx, args) => {
    const messages = await ctx.db
      .query("messages")
      .withIndex("by_channel", (q) => q.eq("channelId", args.channelId))
      .collect();

    return messages.filter(
      (m) =>
        !m.deleted &&
        m.content.toLowerCase().includes(args.term.toLowerCase())
    );
  },
});

// Mutation: Send a message
export const send = mutation({
  args: {
    channelId: v.id("channels"),
    authorId: v.id("users"),
    content: v.string(),
    type: v.optional(
      v.union(v.literal("text"), v.literal("image"), v.literal("file"), v.literal("system"))
    ),
    attachmentUrl: v.optional(v.string()),
    attachmentName: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const messageId = await ctx.db.insert("messages", {
      channelId: args.channelId,
      authorId: args.authorId,
      content: args.content,
      type: args.type ?? "text",
      attachmentUrl: args.attachmentUrl,
      attachmentName: args.attachmentName,
      edited: false,
      deleted: false,
      createdAt: Date.now(),
    });

    // Clear typing indicator for this user
    const typing = await ctx.db
      .query("typing_indicators")
      .withIndex("by_channel_user", (q) =>
        q.eq("channelId", args.channelId).eq("userId", args.authorId)
      )
      .first();

    if (typing) {
      await ctx.db.delete(typing._id);
    }

    // Schedule content moderation check
    await ctx.scheduler.runAfter(0, internal.moderation.checkMessage, {
      messageId,
    });

    return messageId;
  },
});

// Mutation: Edit a message
export const edit = mutation({
  args: {
    id: v.id("messages"),
    content: v.string(),
  },
  handler: async (ctx, args) => {
    const message = await ctx.db.get(args.id);
    if (!message) throw new Error("Message not found");

    await ctx.db.patch(args.id, {
      content: args.content,
      edited: true,
    });
  },
});

// Mutation: Soft-delete a message
export const remove = mutation({
  args: { id: v.id("messages") },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.id, {
      deleted: true,
      content: "[Message deleted]",
    });
  },
});

// Mutation: Add reaction to a message
export const addReaction = mutation({
  args: {
    messageId: v.id("messages"),
    userId: v.id("users"),
    emoji: v.string(),
  },
  handler: async (ctx, args) => {
    // Check for duplicate
    const existing = await ctx.db
      .query("reactions")
      .withIndex("by_message_user", (q) =>
        q.eq("messageId", args.messageId).eq("userId", args.userId)
      )
      .collect();

    const alreadyReacted = existing.find((r) => r.emoji === args.emoji);
    if (alreadyReacted) {
      // Remove reaction (toggle)
      await ctx.db.delete(alreadyReacted._id);
      return;
    }

    return await ctx.db.insert("reactions", {
      messageId: args.messageId,
      userId: args.userId,
      emoji: args.emoji,
      createdAt: Date.now(),
    });
  },
});

// Mutation: Set typing indicator
export const setTyping = mutation({
  args: {
    channelId: v.id("channels"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("typing_indicators")
      .withIndex("by_channel_user", (q) =>
        q.eq("channelId", args.channelId).eq("userId", args.userId)
      )
      .first();

    const expiresAt = Date.now() + 5000; // 5 seconds

    if (existing) {
      await ctx.db.patch(existing._id, { expiresAt });
      return existing._id;
    }

    return await ctx.db.insert("typing_indicators", {
      channelId: args.channelId,
      userId: args.userId,
      expiresAt,
    });
  },
});

// Query: Get who is typing in a channel
export const getTyping = query({
  args: { channelId: v.id("channels") },
  handler: async (ctx, args) => {
    const indicators = await ctx.db
      .query("typing_indicators")
      .withIndex("by_channel", (q) => q.eq("channelId", args.channelId))
      .collect();

    const now = Date.now();
    const active = indicators.filter((t) => t.expiresAt > now);

    const users = await Promise.all(
      active.map(async (t) => {
        const user = await ctx.db.get(t.userId);
        return user?.name ?? "Unknown";
      })
    );

    return users;
  },
});
