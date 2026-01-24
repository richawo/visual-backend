import { v } from "convex/values";
import {
  query,
  mutation,
  internalMutation,
  internalQuery,
  internalAction,
} from "./_generated/server";
import { internal } from "./_generated/api";

// ==================== Public Functions ====================

// Query: Get notifications for a user
export const listByUser = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("notifications")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .order("desc")
      .collect();
  },
});

// Query: Get unread count
export const getUnreadCount = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const notifications = await ctx.db
      .query("notifications")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();

    return notifications.filter((n) => !n.read).length;
  },
});

// Mutation: Mark notification as read
export const markAsRead = mutation({
  args: { id: v.id("notifications") },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.id, { read: true });
  },
});

// Mutation: Mark all as read for a user
export const markAllAsRead = mutation({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const notifications = await ctx.db
      .query("notifications")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();

    for (const notification of notifications) {
      if (!notification.read) {
        await ctx.db.patch(notification._id, { read: true });
      }
    }
  },
});

// ==================== Internal Functions ====================

// Internal Mutation: Create a notification (called by other functions)
export const create = internalMutation({
  args: {
    userId: v.id("users"),
    type: v.union(v.literal("like"), v.literal("comment"), v.literal("follow")),
    message: v.string(),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("notifications", {
      userId: args.userId,
      type: args.type,
      message: args.message,
      read: false,
      createdAt: Date.now(),
    });
  },
});

// Internal Mutation: Send welcome notification to new user
export const sendWelcome = internalMutation({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) return;

    await ctx.db.insert("notifications", {
      userId: args.userId,
      type: "follow",
      message: `Welcome to the platform, ${user.name}!`,
      read: false,
      createdAt: Date.now(),
    });
  },
});

// Internal Query: Get notification stats (for admin dashboard)
export const getStats = internalQuery({
  args: {},
  handler: async (ctx) => {
    const allNotifications = await ctx.db.query("notifications").collect();

    const byType = {
      like: 0,
      comment: 0,
      follow: 0,
    };

    for (const n of allNotifications) {
      byType[n.type]++;
    }

    return {
      total: allNotifications.length,
      unread: allNotifications.filter((n) => !n.read).length,
      byType,
    };
  },
});

// Internal Action: Clean up old notifications
export const cleanupOld = internalAction({
  args: { daysOld: v.number() },
  handler: async (ctx, args) => {
    const cutoff = Date.now() - args.daysOld * 24 * 60 * 60 * 1000;

    // Use internal query to get old notifications
    const oldNotifications = await ctx.runQuery(
      internal.notifications.getOlderThan,
      { cutoff }
    );

    // Delete them using internal mutation
    let deleted = 0;
    for (const notification of oldNotifications) {
      await ctx.runMutation(internal.notifications.deleteOne, {
        id: notification._id,
      });
      deleted++;
    }

    return { deleted };
  },
});

// Internal Query: Get notifications older than a timestamp
export const getOlderThan = internalQuery({
  args: { cutoff: v.number() },
  handler: async (ctx, args) => {
    const all = await ctx.db.query("notifications").collect();
    return all.filter((n) => n.createdAt < args.cutoff);
  },
});

// Internal Mutation: Delete a single notification
export const deleteOne = internalMutation({
  args: { id: v.id("notifications") },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.id);
  },
});
