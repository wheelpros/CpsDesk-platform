/*
 * Where entries sit on the hour grid. Times are minutes from midnight on the
 * entry's own day, so nothing here depends on a time zone.
 */

interface TimedEntry {
  time?: string | null;
  minutes?: number;
}

/** Part of a day, in minutes from midnight. */
export interface MinuteSpan {
  start: number;
  end: number;
}

export interface PlacedEntry<T> extends MinuteSpan {
  entry: T;
  /** Its place among the entries it overlaps, and how many share the width. */
  column: number;
  columns: number;
}

export interface HourRange {
  from: number;
  to: number;
}

export const DAY_MINUTES = 24 * 60;
/** One row of the grid, and the shortest block that still fits a line of text. */
export const ROW_MINUTES = 30;
const DEFAULT_HOURS: HourRange = { from: 7, to: 21 };
const DEFAULT_SCROLL_MINUTE = 8 * 60;

export function minuteOf(time: string): number {
  const [hours, minutes] = time.split(":").map(Number) as [number, number];
  return hours * 60 + minutes;
}

export function timeOfMinute(minute: number): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(Math.floor(minute / 60))}:${pad(minute % 60)}`;
}

/** An entry's drawn span, kept inside its day and never too short to read. */
function spanOf(time: string, minutes = ROW_MINUTES): MinuteSpan {
  const start = Math.min(minuteOf(time), DAY_MINUTES - ROW_MINUTES);
  const end = Math.min(start + Math.max(minutes, ROW_MINUTES), DAY_MINUTES);
  return { start, end };
}

/** A day's timed entries in order; those that overlap sit side by side. */
export function placeEntries<T extends TimedEntry>(entries: readonly T[]): PlacedEntry<T>[] {
  const spans = entries
    .flatMap((entry) => (entry.time ? [{ entry, ...spanOf(entry.time, entry.minutes) }] : []))
    .sort((a, b) => a.start - b.start || b.end - a.end);

  const placed: PlacedEntry<T>[] = [];
  let cluster: PlacedEntry<T>[] = [];
  let columnEnds: number[] = [];
  const closeCluster = () => {
    for (const item of cluster) item.columns = columnEnds.length;
    placed.push(...cluster);
    cluster = [];
    columnEnds = [];
  };

  for (const span of spans) {
    if (columnEnds.every((end) => end <= span.start)) closeCluster();
    const free = columnEnds.findIndex((end) => end <= span.start);
    const column = free === -1 ? columnEnds.length : free;
    columnEnds[column] = span.end;
    cluster.push({ ...span, column, columns: 1 });
  }
  closeCluster();
  return placed;
}

/** The hours to draw: the usual day, widened to whole hours around anything outside it. */
export function hoursFor(placed: readonly MinuteSpan[]): HourRange {
  return placed.reduce<HourRange>(
    ({ from, to }, { start, end }) => ({
      from: Math.min(from, Math.floor(start / 60)),
      to: Math.max(to, Math.ceil(end / 60)),
    }),
    DEFAULT_HOURS,
  );
}

/** The minute to bring into view first: the earliest entry, or eight in the morning. */
export function firstMinute(placed: readonly MinuteSpan[]): number {
  return placed.length ? Math.min(...placed.map(({ start }) => start)) : DEFAULT_SCROLL_MINUTE;
}

/** The start of each row drawn. */
export function rowsOf({ from, to }: HourRange): number[] {
  return Array.from(
    { length: ((to - from) * 60) / ROW_MINUTES },
    (_, i) => from * 60 + i * ROW_MINUTES,
  );
}

/** A row is closed unless some open span covers all of it. */
export const isClosed = (row: number, open: readonly MinuteSpan[]) =>
  !open.some(({ start, end }) => start <= row && end >= row + ROW_MINUTES);
