import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const getByNode = query({
  args: { nodeId: v.id("nodes") },
  handler: async (ctx, args) => {
    const snippets = await ctx.db
      .query("codeSnippets")
      .withIndex("by_node", (q) => q.eq("nodeId", args.nodeId))
      .collect();
    return snippets[0] ?? null;
  },
});

export const create = mutation({
  args: {
    nodeId: v.id("nodes"),
    code: v.string(),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("codeSnippets", args);
  },
});

export const createMany = mutation({
  args: {
    snippets: v.array(
      v.object({
        nodeId: v.id("nodes"),
        code: v.string(),
      })
    ),
  },
  handler: async (ctx, args) => {
    const ids: string[] = [];
    for (const snippet of args.snippets) {
      const id = await ctx.db.insert("codeSnippets", snippet);
      ids.push(id);
    }
    return ids;
  },
});
