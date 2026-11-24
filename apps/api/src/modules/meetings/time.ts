import { TZDate } from "@date-fns/tz";
import type { WeeklyHours } from "@cpsdesk/db";

const DAY_MS = 86_400_000;
const MINUTE_MS = 60_000;
const WEEKDAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;

/**
 * A calendar's days as instants. Pages ask in their own zone, which can be up
 * to fourteen hours either side of UTC, so a day of margin is added each way
 * and the page places each meeting on its own day.
 */
export function rangeOf({ from, to }: { from: string; to: string }) {
  return {
    from: new Date(Date.parse(`${from}T00:00:00Z`) - DAY_MS),
    to: new Date(Date.parse(`${to}T00:00:00Z`) + 2 * DAY_MS),
  };
}

export interface OpenHours {
  timeZone: string;
  slotMinutes: number;
  bufferMinutes: number;
  noticeHours: number;
  horizonDays: number;
  weekly: WeeklyHours;
}

export interface Busy {
  startsAt: Date;
  durationMinutes: number;
}

export interface OpenTimesInput {
  hours: OpenHours;
  timeOff: { dateFrom: string; dateTo: string }[];
  busy: Busy[];
  /** Days, in the staff member's zone, both ends included. */
  fromDate: string;
  toDate: string;
  durationMinutes: number;
  now: Date;
}

/** Days from one ISO date to another, both included. */
export function daysOf(fromDate: string, toDate: string): string[] {
  const days: string[] = [];
  for (
    let at = Date.parse(`${fromDate}T00:00:00Z`);
    at <= Date.parse(`${toDate}T00:00:00Z`);
    at += DAY_MS
  ) {
    days.push(new Date(at).toISOString().slice(0, 10));
  }
  return days;
}

const clockMinutes = (clock: string) => Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3, 5));

/** That day's wall-clock minute in the zone, as an instant; DST gaps move forward as the zone does. */
function instantAt(day: string, minutes: number, timeZone: string): Date {
  const [y, m, d] = day.split("-").map(Number) as [number, number, number];
  return new Date(
    new TZDate(y, m - 1, d, Math.floor(minutes / 60), minutes % 60, timeZone).getTime(),
  );
}

function overlapsBusy(start: Date, end: Date, busy: Busy[], bufferMinutes: number): boolean {
  const pad = bufferMinutes * MINUTE_MS;
  return busy.some(({ startsAt, durationMinutes }) => {
    const busyStart = startsAt.getTime() - pad;
    const busyEnd = startsAt.getTime() + durationMinutes * MINUTE_MS + pad;
    return start.getTime() < busyEnd && end.getTime() > busyStart;
  });
}

/**
 * The times a staff member can be booked: inside their weekly hours, off
 * their days off, clear of their meetings (with the buffer either side),
 * after the notice and within the horizon.
 */
export function openTimes(input: OpenTimesInput): Date[] {
  const { hours, timeOff, busy, durationMinutes, now } = input;
  const earliest = now.getTime() + hours.noticeHours * 3_600_000;
  const latest = now.getTime() + hours.horizonDays * DAY_MS;
  const isOff = (day: string) => timeOff.some((off) => off.dateFrom <= day && day <= off.dateTo);
  const slots: Date[] = [];
  for (const day of daysOf(input.fromDate, input.toDate)) {
    if (isOff(day)) continue;
    const weekday = WEEKDAY_KEYS[new Date(`${day}T12:00:00Z`).getUTCDay()]!;
    for (const [from, to] of hours.weekly[weekday] ?? []) {
      const close = clockMinutes(to);
      for (
        let minute = clockMinutes(from);
        minute + durationMinutes <= close;
        minute += hours.slotMinutes
      ) {
        const start = instantAt(day, minute, hours.timeZone);
        const end = new Date(start.getTime() + durationMinutes * MINUTE_MS);
        if (start.getTime() < earliest || start.getTime() > latest) continue;
        if (overlapsBusy(start, end, busy, hours.bufferMinutes)) continue;
        slots.push(start);
      }
    }
  }
  return slots;
}

/** Today's date in a zone, for windows that start "today" wherever the person is. */
export function todayIn(timeZone: string, now: Date): string {
  return new TZDate(now.getTime(), timeZone).toISOString().slice(0, 10);
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/** The zone to assume before anyone picks one: the agency's region, by its language. */
export function defaultZoneOf(agency: { defaultLocale: "ar" | "en" }): string {
  return agency.defaultLocale === "ar" ? "Asia/Riyadh" : "Europe/London";
}
