"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";

export function ProductGrid({ userId }: { userId: string }) {
  const products = useQuery(api.products.listActive);
  const addToCart = useMutation(api.cart.addItem);

  if (!products) {
    return <div>Loading products...</div>;
  }

  return (
    <div className="product-grid">
      {products.map((product) => (
        <div key={product._id} className="product-card">
          <h3>{product.name}</h3>
          <p>${product.price}</p>
          <p>{product.stock} in stock</p>
          <button
            onClick={() =>
              addToCart({ userId, productId: product._id, quantity: 1 })
            }
          >
            Add to Cart
          </button>
        </div>
      ))}
    </div>
  );
}
