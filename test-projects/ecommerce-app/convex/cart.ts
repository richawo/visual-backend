import { v } from "convex/values";
import { query, mutation } from "./_generated/server";

// Query: Get cart items for a user
export const getByUser = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const items = await ctx.db
      .query("carts")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();

    // Enrich with product data
    const enriched = await Promise.all(
      items.map(async (item) => {
        const product = await ctx.db.get(item.productId);
        return {
          ...item,
          product,
          subtotal: product ? product.price * item.quantity : 0,
        };
      })
    );

    const total = enriched.reduce((sum, item) => sum + item.subtotal, 0);

    return { items: enriched, total };
  },
});

// Mutation: Add item to cart
export const addItem = mutation({
  args: {
    userId: v.id("users"),
    productId: v.id("products"),
    quantity: v.number(),
  },
  handler: async (ctx, args) => {
    // Check product exists and has stock
    const product = await ctx.db.get(args.productId);
    if (!product) throw new Error("Product not found");
    if (product.stock < args.quantity) throw new Error("Insufficient stock");

    // Check if item already in cart
    const existing = await ctx.db
      .query("carts")
      .withIndex("by_user_product", (q) =>
        q.eq("userId", args.userId).eq("productId", args.productId)
      )
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        quantity: existing.quantity + args.quantity,
      });
      return existing._id;
    }

    return await ctx.db.insert("carts", {
      userId: args.userId,
      productId: args.productId,
      quantity: args.quantity,
    });
  },
});

// Mutation: Update cart item quantity
export const updateQuantity = mutation({
  args: {
    id: v.id("carts"),
    quantity: v.number(),
  },
  handler: async (ctx, args) => {
    if (args.quantity <= 0) {
      await ctx.db.delete(args.id);
      return;
    }
    await ctx.db.patch(args.id, { quantity: args.quantity });
  },
});

// Mutation: Remove item from cart
export const removeItem = mutation({
  args: { id: v.id("carts") },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.id);
  },
});

// Mutation: Clear entire cart for a user
export const clear = mutation({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const items = await ctx.db
      .query("carts")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();

    for (const item of items) {
      await ctx.db.delete(item._id);
    }
  },
});
