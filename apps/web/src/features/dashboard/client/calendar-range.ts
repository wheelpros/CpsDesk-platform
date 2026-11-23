import { monthGrid, monthOfDate, shiftMonth } from "@/features/projects/calendar/calendar-grid";

/*
 * The client calendar's three views over one chosen day. Days are
 * YYYY-MM-DD strings worked out in UTC, so no time zone moves them.
 */

export type CalendarView = "day" | "week" | "month";
export const CALENDAR_VIEWS: readonly CalendarView[] = ["day", "week", "month"];

const parse = (date: string) => new Date(`${date}T00:00:00Z`);

export function addDays(date: string, days: number): string {
  const next = parse(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
}

/** The first day of the week holding the date: Monday in English, Saturday in Arabic. */
export function startOfWeek(date: string, weekStart: number): string {
  return addDays(date, -((parse(date).getUTCDay() - weekStart + 7) % 7));
}

export function weekOf(date: string, weekStart: number): string[] {
  const first = startOfWeek(date, weekStart);
  return Array.from({ length: 7 }, (_, i) => addDays(first, i));
}

/** The days a view shows, both ends included; a month covers its whole weeks. */
export function rangeOf(
  view: CalendarView,
  day: string,
  weekStart: number,
): { from: string; to: string } {
  if (view === "day") return { from: day, to: day };
  if (view === "week") {
    const week = weekOf(day, weekStart);
    return { from: week[0]!, to: week[6]! };
  }
  const days = monthGrid(monthOfDate(day), weekStart).flat();
  return { from: days[0]!.date, to: days.at(-1)!.date };
}

/** The chosen day one step back or on: a day, a week, or the first of the next month. */
export function shiftDay(view: CalendarView, day: string, by: 1 | -1): string {
  if (view === "day") return addDays(day, by);
  if (view === "week") return addDays(day, 7 * by);
  return `${shiftMonth(monthOfDate(day), by)}-01`;
}
