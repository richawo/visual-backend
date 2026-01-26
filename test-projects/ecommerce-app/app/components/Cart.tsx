"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";

export function Cart({ userId }: { userId: string }) {
  const cart = useQuery(api.cart.getByUser, { userId });
  const removeItem = useMutation(api.cart.removeItem);
  const updateQuantity = useMutation(api.cart.updateQuantity);
  const placeOrder = useMutation(api.orders.placeOrder);

  if (!cart) {
    return <div>Loading cart...</div>;
  }

  return (
    <div className="cart">
      <h2>Your Cart</h2>
      {cart.items.map((item) => (
        <div key={item._id} className="cart-item">
          <span>{item.product?.name}</span>
          <span>Qty: {item.quantity}</span>
          <span>${item.subtotal.toFixed(2)}</span>
          <button onClick={() => removeItem({ id: item._id })}>Remove</button>
        </div>
      ))}
      <div className="cart-total">Total: ${cart.total.toFixed(2)}</div>
      <button onClick={() => placeOrder({ userId })}>Place Order</button>
    </div>
  );
}
