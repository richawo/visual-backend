import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Mark inactive users as offline every 5 minutes
crons.interval(
  "mark inactive users offline",
  { minutes: 5 },
  internal.users.markInactiveOffline,
  { cutoffMs: 300000 } // 5 minutes
);

// Cleanup expired typing indicators every minute
crons.interval(
  "cleanup typing indicators",
  { minutes: 1 },
  internal.moderation.cleanupTyping,
  {}
);

export default crons;
