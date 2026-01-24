import { v } from "convex/values";
import { action } from "./_generated/server";
import { api, internal } from "./_generated/api";

// Action: Fetch user avatar from external service
export const fetchAvatar = action({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    // Get user from database
    const user = await ctx.runQuery(api.users.get, { id: args.userId });
    if (!user) throw new Error("User not found");

    // Simulate external API call
    const response = await fetch(
      `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.email}`
    );

    if (!response.ok) {
      throw new Error("Failed to fetch avatar");
    }

    const avatarUrl = `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.email}`;

    // Update user with avatar URL
    await ctx.runMutation(api.users.updateProfile, {
      id: args.userId,
      avatarUrl,
    });

    return avatarUrl;
  },
});

// Action: Send email notification (simulated)
export const sendEmail = action({
  args: {
    to: v.string(),
    subject: v.string(),
    body: v.string(),
  },
  handler: async (ctx, args) => {
    // Simulate sending email via external service
    console.log(`Sending email to ${args.to}: ${args.subject}`);

    // In real implementation, you'd call an email API here
    // await fetch("https://api.sendgrid.com/...", { ... })

    return { success: true, messageId: `msg_${Date.now()}` };
  },
});

// Action: Import posts from external blog
export const importFromBlog = action({
  args: {
    authorId: v.id("users"),
    blogUrl: v.string(),
  },
  handler: async (ctx, args) => {
    // Verify author exists
    const author = await ctx.runQuery(api.users.get, { id: args.authorId });
    if (!author) throw new Error("Author not found");

    // Simulate fetching from external blog
    // const response = await fetch(args.blogUrl);
    // const posts = await response.json();

    // Simulated imported posts
    const importedPosts = [
      { title: "Imported Post 1", content: "Content from external blog" },
      { title: "Imported Post 2", content: "More content from external blog" },
    ];

    // Create posts in our database
    const createdIds = [];
    for (const post of importedPosts) {
      const id = await ctx.runMutation(api.posts.create, {
        authorId: args.authorId,
        title: post.title,
        content: post.content,
        published: false,
      });
      createdIds.push(id);
    }

    return { imported: createdIds.length, postIds: createdIds };
  },
});

// Action: Generate post summary using AI (simulated)
export const generateSummary = action({
  args: { postId: v.id("posts") },
  handler: async (ctx, args) => {
    // Get the post
    const post = await ctx.runQuery(api.posts.getWithComments, { id: args.postId });
    if (!post) throw new Error("Post not found");

    // Simulate AI API call
    // const response = await fetch("https://api.openai.com/...", { ... });

    const summary = `Summary of "${post.title}": ${post.content.substring(0, 100)}...`;

    return { summary };
  },
});

// Action: Bulk operations with transaction-like behavior
export const bulkPublish = action({
  args: {
    authorId: v.id("users"),
  },
  handler: async (ctx, args) => {
    // Get all draft posts by author
    const posts = await ctx.runQuery(api.posts.listByAuthor, {
      authorId: args.authorId,
    });

    const drafts = posts.filter((p) => !p.published);

    // Publish each draft
    let published = 0;
    for (const draft of drafts) {
      await ctx.runMutation(api.posts.update, {
        id: draft._id,
        published: true,
      });
      published++;
    }

    // Schedule notification
    await ctx.scheduler.runAfter(0, internal.notifications.create, {
      userId: args.authorId,
      type: "like" as const, // Reusing type for simplicity
      message: `${published} posts have been published!`,
    });

    return { published };
  },
});
