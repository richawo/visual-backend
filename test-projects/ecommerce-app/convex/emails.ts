import { v } from "convex/values";
import { internalAction } from "./_generated/server";
import { api } from "./_generated/api";

// Internal Action: Send order confirmation email
export const sendOrderConfirmation = internalAction({
  args: { orderId: v.id("orders") },
  handler: async (ctx, args) => {
    const order = await ctx.runQuery(api.orders.get, { id: args.orderId });
    if (!order || !order.user) return;

    // Simulate sending email via external service
    console.log(
      `Sending order confirmation to ${order.user.email} for order ${args.orderId}`
    );

    await fetch("https://api.sendgrid.com/v3/mail/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        to: order.user.email,
        subject: `Order Confirmed #${args.orderId}`,
        body: `Your order of $${order.total} has been placed.`,
      }),
    });

    return { sent: true };
  },
});

// Internal Action: Send order status update email
export const sendStatusUpdate = internalAction({
  args: {
    orderId: v.id("orders"),
    newStatus: v.string(),
  },
  handler: async (ctx, args) => {
    const order = await ctx.runQuery(api.orders.get, { id: args.orderId });
    if (!order || !order.user) return;

    console.log(
      `Sending status update to ${order.user.email}: ${args.newStatus}`
    );

    return { sent: true };
  },
});
