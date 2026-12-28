const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export interface TimeLeft {
  unit: "days" | "hours";
  count: number;
}

/**
 * Counted in days until the last one, then in hours. A part of one counts as a
 * whole, unless it is under a minute: the page's clock can be that much behind
 * the server's, and a day just given would show as two.
 */
export function timeLeft(endsAt: string, now: Date): TimeLeft {
  const left = Date.parse(endsAt) - now.getTime() - MINUTE;
  if (left > DAY) return { unit: "days", count: Math.ceil(left / DAY) };
  return { unit: "hours", count: Math.max(1, Math.ceil(left / HOUR)) };
}
