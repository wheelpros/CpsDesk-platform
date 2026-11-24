import { TZDate } from "@date-fns/tz";

/** The zone this browser is in, which every meeting is shown in. */
export const browserZone = (): string => Intl.DateTimeFormat().resolvedOptions().timeZone;

const parts = (iso: string, zone: string) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(iso));

const part = (all: Intl.DateTimeFormatPart[], type: Intl.DateTimeFormatPartTypes) =>
  all.find((p) => p.type === type)?.value ?? "";

/** The day an instant falls on in a zone, as YYYY-MM-DD. */
export function dayOf(iso: string, zone = browserZone()): string {
  const all = parts(iso, zone);
  return `${part(all, "year")}-${part(all, "month")}-${part(all, "day")}`;
}

/** The wall-clock time in a zone, as 14:30 in Latin digits for inputs and grids. */
export function clockOf(iso: string, zone = browserZone()): string {
  const all = parts(iso, zone);
  return `${part(all, "hour")}:${part(all, "minute")}`;
}

/** A day and a time read in a zone, as an instant with its offset. */
export function instantOf(day: string, clock: string, zone = browserZone()): string {
  const [y, m, d] = day.split("-").map(Number) as [number, number, number];
  const [h, min] = clock.split(":").map(Number) as [number, number];
  return new TZDate(y, m - 1, d, h, min, zone).toISOString();
}

/** A meeting's time for reading: "Tue 3 Dec, 10:00–10:30". */
export function whenOf(
  startsAt: string,
  endsAt: string,
  locale: string,
  zone = browserZone(),
): string {
  const format = new Intl.DateTimeFormat(locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: zone,
  });
  return format.formatRange(new Date(startsAt), new Date(endsAt));
}

/** A time for a slot button: "10:30", in the reader's numerals. */
export function timeLabel(iso: string, locale: string, zone = browserZone()): string {
  return new Intl.DateTimeFormat(locale, {
    hour: "numeric",
    minute: "2-digit",
    timeZone: zone,
  }).format(new Date(iso));
}

export function addDays(day: string, days: number): string {
  const at = new Date(`${day}T00:00:00Z`);
  at.setUTCDate(at.getUTCDate() + days);
  return at.toISOString().slice(0, 10);
}
