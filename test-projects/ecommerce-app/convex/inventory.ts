import { v } from "convex/values";
import {
  query,
  internalMutation,
  internalQuery,
  internalAction,
} from "./_generated/server";
import { internal } from "./_generated/api";

// Query: Get inventory log for a product
export const getLog = query({
  args: { productId: v.id("products") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("inventory_logs")
      .withIndex("by_product", (q) => q.eq("productId", args.productId))
      .order("desc")
      .collect();
  },
});

// Internal Mutation: Log stock deductions after an order
export const logOrderDeductions = internalMutation({
  args: { orderId: v.id("orders") },
  handler: async (ctx, args) => {
    const order = await ctx.db.get(args.orderId);
    if (!order) return;

    for (const item of order.items) {
      await ctx.db.insert("inventory_logs", {
        productId: item.productId,
        change: -item.quantity,
        reason: `Order ${args.orderId}`,
        createdAt: Date.now(),
      });
    }
  },
});

// Internal Mutation: Restore stock when order is cancelled
export const restoreOrderStock = internalMutation({
  args: { orderId: v.id("orders") },
  handler: async (ctx, args) => {
    const order = await ctx.db.get(args.orderId);
    if (!order) return;

    for (const item of order.items) {
      const product = await ctx.db.get(item.productId);
      if (product) {
        await ctx.db.patch(item.productId, {
          stock: product.stock + item.quantity,
        });

        await ctx.db.insert("inventory_logs", {
          productId: item.productId,
          change: item.quantity,
          reason: `Cancelled order ${args.orderId}`,
          createdAt: Date.now(),
        });
      }
    }
  },
});

// Internal Query: Get low stock products
export const getLowStock = internalQuery({
  args: { threshold: v.number() },
  handler: async (ctx, args) => {
    const products = await ctx.db
      .query("products")
      .withIndex("by_active", (q) => q.eq("active", true))
      .collect();

    return products.filter((p) => p.stock <= args.threshold);
  },
});

// Internal Action: Check inventory and send alerts
export const checkAndAlert = internalAction({
  args: {},
  handler: async (ctx) => {
    const lowStock = await ctx.runQuery(internal.inventory.getLowStock, {
      threshold: 5,
    });

    if (lowStock.length > 0) {
      await ctx.runMutation(internal.inventory.createLowStockAlerts, {
        productIds: lowStock.map((p) => p._id),
      });
    }

    return { checked: true, lowStockCount: lowStock.length };
  },
});

// Internal Mutation: Create alerts for low stock products
export const createLowStockAlerts = internalMutation({
  args: { productIds: v.array(v.id("products")) },
  handler: async (ctx, args) => {
    for (const productId of args.productIds) {
      const product = await ctx.db.get(productId);
      if (product) {
        await ctx.db.insert("inventory_logs", {
          productId,
          change: 0,
          reason: `LOW STOCK ALERT: ${product.stock} remaining`,
          createdAt: Date.now(),
        });
      }
    }
  },
});
