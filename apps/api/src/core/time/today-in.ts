import { TZDate } from "@date-fns/tz";

/** The calendar day an instant falls on in a zone, as YYYY-MM-DD. */
export function todayIn(timeZone: string, now: Date): string {
  return new TZDate(now.getTime(), timeZone).toISOString().slice(0, 10);
}
