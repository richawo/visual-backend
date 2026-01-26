import { v } from "convex/values";
import { action } from "./_generated/server";
import { api, internal } from "./_generated/api";

// Action: Process payment via external payment provider
export const processPayment = action({
  args: {
    orderId: v.id("orders"),
    paymentMethod: v.string(),
  },
  handler: async (ctx, args) => {
    // Get the order
    const order = await ctx.runQuery(api.orders.get, { id: args.orderId });
    if (!order) throw new Error("Order not found");
    if (order.status !== "pending") throw new Error("Order already processed");

    // Simulate external payment API call
    const paymentResult = await fetch("https://api.stripe.com/v1/payment_intents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: Math.round(order.total * 100),
        currency: "usd",
        payment_method: args.paymentMethod,
      }),
    });

    // Simulated response
    const paymentIntentId = `pi_${Date.now()}`;

    // Confirm the order
    await ctx.runMutation(api.orders.updateStatus, {
      id: args.orderId,
      status: "confirmed",
    });

    return { success: true, paymentIntentId };
  },
});

// Action: Handle refund for a cancelled order
export const processRefund = action({
  args: { orderId: v.id("orders") },
  handler: async (ctx, args) => {
    const order = await ctx.runQuery(api.orders.get, { id: args.orderId });
    if (!order) throw new Error("Order not found");

    // Simulate refund API call
    console.log(`Processing refund for order ${args.orderId}, amount: ${order.total}`);

    // Cancel the order and restore stock
    await ctx.runMutation(api.orders.cancel, { id: args.orderId });

    return { refunded: true, amount: order.total };
  },
});

// Action: Generate sales report
export const generateSalesReport = action({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const orders = await ctx.runQuery(api.orders.listByUser, {
      userId: args.userId,
    });

    const delivered = orders.filter((o) => o.status === "delivered");
    const totalSpent = delivered.reduce((sum, o) => sum + o.total, 0);

    return {
      totalOrders: orders.length,
      deliveredOrders: delivered.length,
      totalSpent,
      averageOrderValue: delivered.length > 0 ? totalSpent / delivered.length : 0,
    };
  },
});
