"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";

export function OrderHistory({ userId }: { userId: string }) {
  const orders = useQuery(api.orders.listByUser, { userId });
  const cancelOrder = useMutation(api.orders.cancel);

  if (!orders) {
    return <div>Loading orders...</div>;
  }

  return (
    <div className="order-history">
      <h2>Order History</h2>
      {orders.map((order) => (
        <div key={order._id} className="order">
          <p>Status: {order.status}</p>
          <p>Total: ${order.total.toFixed(2)}</p>
          <p>{order.items.length} items</p>
          {order.status === "pending" && (
            <button onClick={() => cancelOrder({ id: order._id })}>
              Cancel
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
