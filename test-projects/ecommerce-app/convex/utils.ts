// Utility functions - NOT Convex functions

export function formatCurrency(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

export function calculateTax(subtotal: number, rate: number = 0.08): number {
  return subtotal * rate;
}

export function generateOrderNumber(): string {
  const prefix = "ORD";
  const timestamp = Date.now().toString(36).toUpperCase();
  return `${prefix}-${timestamp}`;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
