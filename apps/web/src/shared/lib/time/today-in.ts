import { TZDate } from "@date-fns/tz";

/** The calendar day it is in a zone, as YYYY-MM-DD. */
export function todayIn(timeZone: string, now = new Date()): string {
  return new TZDate(now.getTime(), timeZone).toISOString().slice(0, 10);
}

/** The date and time it is in a zone, as YYYY-MM-DDTHH:mm. */
export function nowIn(timeZone: string, now = new Date()): string {
  return new TZDate(now.getTime(), timeZone).toISOString().slice(0, 16);
}
