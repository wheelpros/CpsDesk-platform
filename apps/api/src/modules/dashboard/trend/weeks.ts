/*
 * The eight points of a dashboard trend: the end of each of the last seven
 * weeks, then now. Weeks run Monday to Sunday in UTC.
 */

const DAY_MS = 86_400_000;
export const TREND_WEEKS = 8;

export interface TrendPoint {
  /** The instant the state is read at. */
  at: Date;
  /** When the week being counted began. */
  weekStart: Date;
  /** The week's last day, or the agency's today for the current week: what "overdue" is judged against. */
  day: string;
}

const isoDay = (date: Date) => date.toISOString().slice(0, 10);

/** Monday 00:00 UTC of the week holding the instant. */
export function startOfWeek(now: Date): Date {
  const midnight = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const sinceMonday = (new Date(midnight).getUTCDay() + 6) % 7;
  return new Date(midnight - sinceMonday * DAY_MS);
}

export function trendPoints(now: Date, today: string): TrendPoint[] {
  const thisWeek = startOfWeek(now).getTime();
  const past = Array.from({ length: TREND_WEEKS - 1 }, (_, i) => {
    const end = thisWeek - (TREND_WEEKS - 2 - i) * 7 * DAY_MS;
    return {
      at: new Date(end - 1),
      weekStart: new Date(end - 7 * DAY_MS),
      day: isoDay(new Date(end - DAY_MS)),
    };
  });
  return [...past, { at: now, weekStart: new Date(thisWeek), day: today }];
}
