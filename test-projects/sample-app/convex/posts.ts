import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { api, internal } from "./_generated/api";

// Query: Get all published posts with author info
export const listPublished = query({
  args: {},
  handler: async (ctx) => {
    const posts = await ctx.db
      .query("posts")
      .withIndex("by_published", (q) => q.eq("published", true))
      .collect();

    // Enrich with author data
    const enrichedPosts = await Promise.all(
      posts.map(async (post) => {
        const author = await ctx.db.get(post.authorId);
        return { ...post, author };
      })
    );

    return enrichedPosts;
  },
});

// Query: Get posts by a specific author
export const listByAuthor = query({
  args: { authorId: v.id("users") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("posts")
      .withIndex("by_author", (q) => q.eq("authorId", args.authorId))
      .collect();
  },
});

// Query: Get a single post with comments
export const getWithComments = query({
  args: { id: v.id("posts") },
  handler: async (ctx, args) => {
    const post = await ctx.db.get(args.id);
    if (!post) return null;

    const author = await ctx.db.get(post.authorId);
    const comments = await ctx.db
      .query("comments")
      .withIndex("by_post", (q) => q.eq("postId", args.id))
      .collect();

    // Get comment authors
    const enrichedComments = await Promise.all(
      comments.map(async (comment) => {
        const commentAuthor = await ctx.db.get(comment.authorId);
        return { ...comment, author: commentAuthor };
      })
    );

    return { ...post, author, comments: enrichedComments };
  },
});

// Query: Get post statistics
export const getStats = query({
  args: { authorId: v.id("users") },
  handler: async (ctx, args) => {
    const posts = await ctx.db
      .query("posts")
      .withIndex("by_author", (q) => q.eq("authorId", args.authorId))
      .collect();

    const totalLikes = posts.reduce((sum, post) => sum + post.likes, 0);
    const publishedCount = posts.filter((p) => p.published).length;

    return {
      totalPosts: posts.length,
      publishedPosts: publishedCount,
      draftPosts: posts.length - publishedCount,
      totalLikes,
    };
  },
});

// Mutation: Create a new post
export const create = mutation({
  args: {
    authorId: v.id("users"),
    title: v.string(),
    content: v.string(),
    published: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    // Verify author exists
    const author = await ctx.db.get(args.authorId);
    if (!author) {
      throw new Error("Author not found");
    }

    const now = Date.now();
    return await ctx.db.insert("posts", {
      authorId: args.authorId,
      title: args.title,
      content: args.content,
      published: args.published ?? false,
      likes: 0,
      createdAt: now,
      updatedAt: now,
    });
  },
});

// Mutation: Update a post
export const update = mutation({
  args: {
    id: v.id("posts"),
    title: v.optional(v.string()),
    content: v.optional(v.string()),
    published: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const { id, ...updates } = args;
    const filteredUpdates = Object.fromEntries(
      Object.entries(updates).filter(([_, v]) => v !== undefined)
    );

    await ctx.db.patch(id, {
      ...filteredUpdates,
      updatedAt: Date.now(),
    });
  },
});

// Mutation: Like a post
export const like = mutation({
  args: {
    postId: v.id("posts"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const post = await ctx.db.get(args.postId);
    if (!post) throw new Error("Post not found");

    // Increment likes
    await ctx.db.patch(args.postId, {
      likes: post.likes + 1,
    });

    // Notify the post author (if not liking own post)
    if (post.authorId !== args.userId) {
      await ctx.scheduler.runAfter(0, internal.notifications.create, {
        userId: post.authorId,
        type: "like" as const,
        message: "Someone liked your post!",
      });
    }
  },
});

// Mutation: Add a comment to a post
export const addComment = mutation({
  args: {
    postId: v.id("posts"),
    authorId: v.id("users"),
    content: v.string(),
  },
  handler: async (ctx, args) => {
    const post = await ctx.db.get(args.postId);
    if (!post) throw new Error("Post not found");

    const commentId = await ctx.db.insert("comments", {
      postId: args.postId,
      authorId: args.authorId,
      content: args.content,
      createdAt: Date.now(),
    });

    // Notify the post author (if not commenting on own post)
    if (post.authorId !== args.authorId) {
      await ctx.scheduler.runAfter(0, internal.notifications.create, {
        userId: post.authorId,
        type: "comment" as const,
        message: "Someone commented on your post!",
      });
    }

    return commentId;
  },
});

// Mutation: Delete a post and its comments
export const remove = mutation({
  args: { id: v.id("posts") },
  handler: async (ctx, args) => {
    // Delete all comments first
    const comments = await ctx.db
      .query("comments")
      .withIndex("by_post", (q) => q.eq("postId", args.id))
      .collect();

    for (const comment of comments) {
      await ctx.db.delete(comment._id);
    }

    // Delete the post
    await ctx.db.delete(args.id);
  },
});
