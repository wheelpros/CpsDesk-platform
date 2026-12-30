const DAY_MS = 24 * 60 * 60 * 1000;

const parse = (day: string) => new Date(`${day}T00:00:00Z`);
const format = (date: Date) => date.toISOString().slice(0, 10);
const plusDays = (date: Date, days: number) => new Date(date.getTime() + days * DAY_MS);

/** The same day of a later month, or that month's last day when it is shorter. */
function plusMonths(date: Date, months: number): Date {
  const moved = new Date(date);
  moved.setUTCDate(1);
  moved.setUTCMonth(moved.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(moved.getUTCFullYear(), moved.getUTCMonth() + 1, 0));
  moved.setUTCDate(Math.min(date.getUTCDate(), lastDay.getUTCDate()));
  return moved;
}

const monthsBetween = (from: Date, to: Date) =>
  (to.getUTCFullYear() - from.getUTCFullYear()) * 12 + to.getUTCMonth() - from.getUTCMonth();

/**
 * The dates of a renewal: from the day after the old end, for as long again.
 * Whole months stay whole months, so a year is followed by a year.
 */
export function nextTerm(startsOn: string, endsOn: string): { startsOn: string; endsOn: string } {
  const start = parse(startsOn);
  const next = plusDays(parse(endsOn), 1);
  const wholeMonths = next.getUTCDate() === start.getUTCDate();
  const end = wholeMonths
    ? plusDays(plusMonths(next, monthsBetween(start, next)), -1)
    : plusDays(next, (next.getTime() - start.getTime()) / DAY_MS - 1);
  return { startsOn: format(next), endsOn: format(end) };
}
