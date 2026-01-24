import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Clean up old notifications every day at midnight
crons.daily(
  "cleanup old notifications",
  { hourUTC: 0, minuteUTC: 0 },
  internal.notifications.cleanupOld,
  { daysOld: 30 }
);

export default crons;
