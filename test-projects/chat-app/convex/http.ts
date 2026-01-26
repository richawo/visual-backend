import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { api } from "./_generated/api";

const http = httpRouter();

// Webhook for incoming messages from external integrations
http.route({
  path: "/webhook/incoming",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const body = await request.json();

    if (!body.channelId || !body.authorId || !body.content) {
      return new Response("Missing required fields", { status: 400 });
    }

    await ctx.runMutation(api.messages.send, {
      channelId: body.channelId,
      authorId: body.authorId,
      content: body.content,
    });

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }),
});

// Public channel list API
http.route({
  path: "/api/channels",
  method: "GET",
  handler: httpAction(async (ctx) => {
    const channels = await ctx.runQuery(api.channels.listPublic);

    return new Response(JSON.stringify(channels), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
      },
    });
  }),
});

export default http;
