import { v } from "convex/values";
import { query, mutation, internalMutation } from "./_generated/server";

// Query: Get user by ID
export const get = query({
  args: { id: v.id("users") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

// Query: Get user by email
export const getByEmail = query({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", args.email))
      .first();
  },
});

// Query: List all online users
export const listOnline = query({
  args: {},
  handler: async (ctx) => {
    const users = await ctx.db.query("users").collect();
    return users.filter((u) => u.status !== "offline");
  },
});

// Mutation: Create or update user on login
export const upsert = mutation({
  args: {
    name: v.string(),
    email: v.string(),
    avatarUrl: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", args.email))
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        name: args.name,
        avatarUrl: args.avatarUrl,
        status: "online",
        lastSeen: Date.now(),
      });
      return existing._id;
    }

    return await ctx.db.insert("users", {
      name: args.name,
      email: args.email,
      avatarUrl: args.avatarUrl,
      status: "online",
      lastSeen: Date.now(),
      createdAt: Date.now(),
    });
  },
});

// Mutation: Update user presence status
export const updatePresence = mutation({
  args: {
    userId: v.id("users"),
    status: v.union(v.literal("online"), v.literal("away"), v.literal("offline")),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.userId, {
      status: args.status,
      lastSeen: Date.now(),
    });
  },
});

// Internal Mutation: Mark inactive users as offline
export const markInactiveOffline = internalMutation({
  args: { cutoffMs: v.number() },
  handler: async (ctx, args) => {
    const cutoff = Date.now() - args.cutoffMs;
    const users = await ctx.db.query("users").collect();

    let marked = 0;
    for (const user of users) {
      if (user.status !== "offline" && user.lastSeen < cutoff) {
        await ctx.db.patch(user._id, { status: "offline" });
        marked++;
      }
    }
    return { marked };
  },
});
