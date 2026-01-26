import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { api } from "./_generated/api";

const http = httpRouter();

// Webhook for external task creation (e.g. from GitHub issues)
http.route({
  path: "/webhook/tasks",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const body = await request.json();

    if (!body.title || !body.projectId || !body.reporterId) {
      return new Response("Missing required fields", { status: 400 });
    }

    const taskId = await ctx.runMutation(api.tasks.create, {
      title: body.title,
      description: body.description,
      projectId: body.projectId,
      reporterId: body.reporterId,
      priority: body.priority ?? "medium",
    });

    return new Response(JSON.stringify({ taskId }), {
      status: 201,
      headers: { "Content-Type": "application/json" },
    });
  }),
});

// Health check
http.route({
  path: "/health",
  method: "GET",
  handler: httpAction(async () => {
    return new Response(
      JSON.stringify({ status: "ok", service: "task-tracker", timestamp: Date.now() }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  }),
});

export default http;
