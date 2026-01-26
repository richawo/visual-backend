import { v } from "convex/values";
import {
  internalMutation,
  internalQuery,
  internalAction,
} from "./_generated/server";
import { internal } from "./_generated/api";

// Internal Action: Check a message for inappropriate content
export const checkMessage = internalAction({
  args: { messageId: v.id("messages") },
  handler: async (ctx, args) => {
    const message = await ctx.runQuery(internal.moderation.getMessage, {
      id: args.messageId,
    });

    if (!message || message.deleted) return { flagged: false };

    // Simulated content moderation via external API
    const blockedWords = ["spam", "scam", "phishing"];
    const isFlagged = blockedWords.some((word) =>
      message.content.toLowerCase().includes(word)
    );

    if (isFlagged) {
      await ctx.runMutation(internal.moderation.flagMessage, {
        messageId: args.messageId,
      });
    }

    return { flagged: isFlagged };
  },
});

// Internal Query: Get a message by ID
export const getMessage = internalQuery({
  args: { id: v.id("messages") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

// Internal Mutation: Flag a message as inappropriate
export const flagMessage = internalMutation({
  args: { messageId: v.id("messages") },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.messageId, {
      deleted: true,
      content: "[Message removed by moderation]",
    });
  },
});

// Internal Action: Cleanup expired typing indicators
export const cleanupTyping = internalAction({
  args: {},
  handler: async (ctx) => {
    const expired = await ctx.runQuery(internal.moderation.getExpiredTyping, {});
    for (const id of expired) {
      await ctx.runMutation(internal.moderation.deleteTypingIndicator, { id });
    }
    return { cleaned: expired.length };
  },
});

// Internal Query: Get expired typing indicator IDs
export const getExpiredTyping = internalQuery({
  args: {},
  handler: async (ctx) => {
    const all = await ctx.db.query("typing_indicators").collect();
    const now = Date.now();
    return all.filter((t) => t.expiresAt <= now).map((t) => t._id);
  },
});

// Internal Mutation: Delete a typing indicator
export const deleteTypingIndicator = internalMutation({
  args: { id: v.id("typing_indicators") },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.id);
  },
});
