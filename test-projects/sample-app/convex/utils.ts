// Utility functions used across the backend
// These are NOT Convex functions, just plain TypeScript helpers

export function formatDate(timestamp: number): string {
  return new Date(timestamp).toISOString();
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-");
}

export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength - 3) + "...";
}

export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

export function generateId(): string {
  return Math.random().toString(36).substring(2, 15);
}

// Type guards
export function isValidRole(role: string): role is "admin" | "user" {
  return role === "admin" || role === "user";
}

export function isValidNotificationType(
  type: string
): type is "like" | "comment" | "follow" {
  return type === "like" || type === "comment" || type === "follow";
}
