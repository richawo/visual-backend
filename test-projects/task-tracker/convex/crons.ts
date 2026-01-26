import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Clean up old activity logs every week
crons.weekly(
  "cleanup old activity",
  { dayOfWeek: "sunday", hourUTC: 3, minuteUTC: 0 },
  internal.activityLog.cleanup,
  { daysOld: 90 }
);

export default crons;
