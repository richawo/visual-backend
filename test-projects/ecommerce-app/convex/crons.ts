import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Check inventory levels every hour
crons.hourly(
  "check inventory levels",
  { minuteUTC: 0 },
  internal.inventory.checkAndAlert,
  {}
);

export default crons;
