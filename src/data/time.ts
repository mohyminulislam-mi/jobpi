/**
 * Seed dates are relative to server start, so "5 days left" in the design
 * stays "5 days left" whenever the mock data is loaded.
 */
const NOW = Date.now();
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

export const hoursAgo = (h: number) => new Date(NOW - h * HOUR).toISOString();
export const daysAgo = (d: number) => new Date(NOW - d * DAY).toISOString();
/** End of the day `d` days from now (23:59 local), like a real application deadline. */
export const daysFromNow = (d: number) => {
  const t = new Date(NOW + d * DAY);
  t.setHours(23, 59, 0, 0);
  return t.toISOString();
};
/** A specific time `d` days ahead, e.g. interview at 11:00. */
export const atDaysFromNow = (d: number, hour: number, minute = 0) => {
  const t = new Date(NOW + d * DAY);
  t.setHours(hour, minute, 0, 0);
  return t.toISOString();
};
