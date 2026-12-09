const DAY_MS = 86_400_000;

/** Whole days between the two local calendar days: 0 today, 1 yesterday. */
export function daysAgo(iso: string, now = new Date()): number {
  const start = (at: Date) => new Date(at.getFullYear(), at.getMonth(), at.getDate()).getTime();
  return Math.round((start(now) - start(new Date(iso))) / DAY_MS);
}
