import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { internal } from "./_generated/api";

// Query: Get orders for a user
export const listByUser = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("orders")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .order("desc")
      .collect();
  },
});

// Query: Get a single order
export const get = query({
  args: { id: v.id("orders") },
  handler: async (ctx, args) => {
    const order = await ctx.db.get(args.id);
    if (!order) return null;

    const user = await ctx.db.get(order.userId);
    return { ...order, user };
  },
});

// Query: Get orders by status (admin)
export const listByStatus = query({
  args: {
    status: v.union(
      v.literal("pending"),
      v.literal("confirmed"),
      v.literal("shipped"),
      v.literal("delivered"),
      v.literal("cancelled")
    ),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("orders")
      .withIndex("by_status", (q) => q.eq("status", args.status))
      .collect();
  },
});

// Mutation: Place an order from cart
export const placeOrder = mutation({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    // Get cart items
    const cartItems = await ctx.db
      .query("carts")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();

    if (cartItems.length === 0) throw new Error("Cart is empty");

    // Build order items and validate stock
    const orderItems = [];
    let total = 0;

    for (const item of cartItems) {
      const product = await ctx.db.get(item.productId);
      if (!product) throw new Error(`Product ${item.productId} not found`);
      if (product.stock < item.quantity) {
        throw new Error(`Insufficient stock for ${product.name}`);
      }

      orderItems.push({
        productId: item.productId,
        name: product.name,
        price: product.price,
        quantity: item.quantity,
      });
      total += product.price * item.quantity;
    }

    const now = Date.now();
    const orderId = await ctx.db.insert("orders", {
      userId: args.userId,
      items: orderItems,
      total,
      status: "pending",
      createdAt: now,
      updatedAt: now,
    });

    // Deduct stock for each product
    for (const item of cartItems) {
      const product = await ctx.db.get(item.productId);
      if (product) {
        await ctx.db.patch(item.productId, {
          stock: product.stock - item.quantity,
        });
      }
    }

    // Clear the cart
    for (const item of cartItems) {
      await ctx.db.delete(item._id);
    }

    // Schedule inventory logging
    await ctx.scheduler.runAfter(0, internal.inventory.logOrderDeductions, {
      orderId,
    });

    // Schedule order confirmation email
    await ctx.scheduler.runAfter(0, internal.emails.sendOrderConfirmation, {
      orderId,
    });

    return orderId;
  },
});

// Mutation: Update order status
export const updateStatus = mutation({
  args: {
    id: v.id("orders"),
    status: v.union(
      v.literal("confirmed"),
      v.literal("shipped"),
      v.literal("delivered"),
      v.literal("cancelled")
    ),
  },
  handler: async (ctx, args) => {
    const order = await ctx.db.get(args.id);
    if (!order) throw new Error("Order not found");

    await ctx.db.patch(args.id, {
      status: args.status,
      updatedAt: Date.now(),
    });

    // If cancelled, restore stock
    if (args.status === "cancelled") {
      await ctx.scheduler.runAfter(0, internal.inventory.restoreOrderStock, {
        orderId: args.id,
      });
    }

    // Send status update email
    await ctx.scheduler.runAfter(0, internal.emails.sendStatusUpdate, {
      orderId: args.id,
      newStatus: args.status,
    });
  },
});

// Mutation: Cancel an order
export const cancel = mutation({
  args: { id: v.id("orders") },
  handler: async (ctx, args) => {
    const order = await ctx.db.get(args.id);
    if (!order) throw new Error("Order not found");
    if (order.status !== "pending" && order.status !== "confirmed") {
      throw new Error("Cannot cancel order in current status");
    }

    await ctx.db.patch(args.id, {
      status: "cancelled",
      updatedAt: Date.now(),
    });

    // Restore stock
    await ctx.scheduler.runAfter(0, internal.inventory.restoreOrderStock, {
      orderId: args.id,
    });
  },
});
