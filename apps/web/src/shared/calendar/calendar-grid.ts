/*
 * The month grid behind every projects calendar. Days are YYYY-MM-DD strings
 * in the calendar's own terms, never local Date objects, so a time zone can't
 * move a phase to the day before.
 */

export interface GridDay {
  date: string;
  day: number;
  inMonth: boolean;
}

const pad = (n: number) => String(n).padStart(2, "0");
const iso = (date: Date) =>
  `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
const parseMonth = (month: string) => {
  const [year, m] = month.split("-").map(Number) as [number, number];
  return { year, monthIndex: m - 1 };
};

/** Saturday in Arabic, as the original portal's calendars did; Monday in every other language. */
export const weekStartFor = (language: string): 1 | 6 => (language.startsWith("ar") ? 6 : 1);

/** The weeks covering a month, whole weeks from the first weekday to the last. */
export function monthGrid(month: string, weekStart: number): GridDay[][] {
  const { year, monthIndex } = parseMonth(month);
  const first = new Date(Date.UTC(year, monthIndex, 1));
  const lead = (first.getUTCDay() - weekStart + 7) % 7;
  const cursor = new Date(Date.UTC(year, monthIndex, 1 - lead));
  const weeks: GridDay[][] = [];
  do {
    const week: GridDay[] = [];
    for (let i = 0; i < 7; i++) {
      week.push({
        date: iso(cursor),
        day: cursor.getUTCDate(),
        inMonth: cursor.getUTCMonth() === monthIndex,
      });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    weeks.push(week);
  } while (cursor.getUTCMonth() === monthIndex);
  return weeks;
}

/** The seven weekday numbers (0 = Sunday) in the order the grid's columns show them. */
export const weekdayOrder = (weekStart: number) =>
  Array.from({ length: 7 }, (_, i) => (weekStart + i) % 7);

export function shiftMonth(month: string, by: number): string {
  const { year, monthIndex } = parseMonth(month);
  const date = new Date(Date.UTC(year, monthIndex + by, 1));
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}`;
}

export const monthOfDate = (date: string) => date.slice(0, 7);

/** Today in the browser's own calendar. */
export function today(now = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Entries by day, so each cell finds its own. */
export function byDay<T extends { date: string }>(entries: readonly T[]): Map<string, T[]> {
  const days = new Map<string, T[]>();
  for (const entry of entries) days.set(entry.date, [...(days.get(entry.date) ?? []), entry]);
  return days;
}
