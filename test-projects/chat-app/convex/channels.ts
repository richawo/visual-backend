import { v } from "convex/values";
import { query, mutation } from "./_generated/server";

// Query: List channels for a user
export const listForUser = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const memberships = await ctx.db
      .query("channel_members")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();

    const channels = await Promise.all(
      memberships.map(async (m) => {
        const channel = await ctx.db.get(m.channelId);
        return channel ? { ...channel, role: m.role } : null;
      })
    );

    return channels.filter(Boolean);
  },
});

// Query: Get channel with members
export const getWithMembers = query({
  args: { id: v.id("channels") },
  handler: async (ctx, args) => {
    const channel = await ctx.db.get(args.id);
    if (!channel) return null;

    const memberships = await ctx.db
      .query("channel_members")
      .withIndex("by_channel", (q) => q.eq("channelId", args.id))
      .collect();

    const members = await Promise.all(
      memberships.map(async (m) => {
        const user = await ctx.db.get(m.userId);
        return user ? { ...user, role: m.role } : null;
      })
    );

    return { ...channel, members: members.filter(Boolean) };
  },
});

// Query: List public channels
export const listPublic = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db
      .query("channels")
      .withIndex("by_type", (q) => q.eq("type", "public"))
      .collect();
  },
});

// Mutation: Create a new channel
export const create = mutation({
  args: {
    name: v.string(),
    description: v.optional(v.string()),
    type: v.union(v.literal("public"), v.literal("private"), v.literal("dm")),
    createdBy: v.id("users"),
  },
  handler: async (ctx, args) => {
    const channelId = await ctx.db.insert("channels", {
      name: args.name,
      description: args.description,
      type: args.type,
      createdBy: args.createdBy,
      createdAt: Date.now(),
    });

    // Add creator as owner
    await ctx.db.insert("channel_members", {
      channelId,
      userId: args.createdBy,
      role: "owner",
      joinedAt: Date.now(),
    });

    return channelId;
  },
});

// Mutation: Join a channel
export const join = mutation({
  args: {
    channelId: v.id("channels"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("channel_members")
      .withIndex("by_channel_user", (q) =>
        q.eq("channelId", args.channelId).eq("userId", args.userId)
      )
      .first();

    if (existing) return existing._id;

    return await ctx.db.insert("channel_members", {
      channelId: args.channelId,
      userId: args.userId,
      role: "member",
      joinedAt: Date.now(),
    });
  },
});

// Mutation: Leave a channel
export const leave = mutation({
  args: {
    channelId: v.id("channels"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const membership = await ctx.db
      .query("channel_members")
      .withIndex("by_channel_user", (q) =>
        q.eq("channelId", args.channelId).eq("userId", args.userId)
      )
      .first();

    if (membership) {
      await ctx.db.delete(membership._id);
    }
  },
});

// Mutation: Delete a channel and all its data
export const remove = mutation({
  args: { id: v.id("channels") },
  handler: async (ctx, args) => {
    // Delete all messages
    const messages = await ctx.db
      .query("messages")
      .withIndex("by_channel", (q) => q.eq("channelId", args.id))
      .collect();

    for (const msg of messages) {
      // Delete reactions on each message
      const reactions = await ctx.db
        .query("reactions")
        .withIndex("by_message", (q) => q.eq("messageId", msg._id))
        .collect();
      for (const reaction of reactions) {
        await ctx.db.delete(reaction._id);
      }
      await ctx.db.delete(msg._id);
    }

    // Delete memberships
    const members = await ctx.db
      .query("channel_members")
      .withIndex("by_channel", (q) => q.eq("channelId", args.id))
      .collect();
    for (const member of members) {
      await ctx.db.delete(member._id);
    }

    // Delete typing indicators
    const typing = await ctx.db
      .query("typing_indicators")
      .withIndex("by_channel", (q) => q.eq("channelId", args.id))
      .collect();
    for (const t of typing) {
      await ctx.db.delete(t._id);
    }

    await ctx.db.delete(args.id);
  },
});
