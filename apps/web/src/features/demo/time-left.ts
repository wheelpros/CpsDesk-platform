const HOUR = 3_600_000;
const DAY = 24 * HOUR;

export interface TimeLeft {
  unit: "days" | "hours";
  count: number;
}

/** Counted in days until the last one, then in hours. A part of one counts as a whole. */
export function timeLeft(endsAt: string, now: Date): TimeLeft {
  const left = Math.max(0, Date.parse(endsAt) - now.getTime());
  if (left > DAY) return { unit: "days", count: Math.ceil(left / DAY) };
  return { unit: "hours", count: Math.max(1, Math.ceil(left / HOUR)) };
}
