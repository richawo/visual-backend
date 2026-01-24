import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { api } from "./_generated/api";

const http = httpRouter();

// Webhook endpoint for external services
http.route({
  path: "/webhook/posts",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const body = await request.json();

    // Validate webhook payload
    if (!body.authorId || !body.title || !body.content) {
      return new Response("Invalid payload", { status: 400 });
    }

    // Create the post
    const postId = await ctx.runMutation(api.posts.create, {
      authorId: body.authorId,
      title: body.title,
      content: body.content,
      published: body.published ?? false,
    });

    return new Response(JSON.stringify({ postId }), {
      status: 201,
      headers: { "Content-Type": "application/json" },
    });
  }),
});

// Public API endpoint to get published posts
http.route({
  path: "/api/posts",
  method: "GET",
  handler: httpAction(async (ctx) => {
    const posts = await ctx.runQuery(api.posts.listPublished);

    return new Response(JSON.stringify(posts), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
      },
    });
  }),
});

// Health check endpoint
http.route({
  path: "/health",
  method: "GET",
  handler: httpAction(async () => {
    return new Response(JSON.stringify({ status: "ok", timestamp: Date.now() }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }),
});

export default http;
