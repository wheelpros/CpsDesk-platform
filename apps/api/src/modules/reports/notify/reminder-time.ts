import { TZDate } from "@date-fns/tz";

const REMINDER_HOUR = 16;

/** Four in the afternoon on the due day, where the agency is. */
export function reminderTime(dueDate: string, timeZone: string): Date {
  const [year, month, day] = dueDate.split("-").map(Number) as [number, number, number];
  return new Date(new TZDate(year, month - 1, day, REMINDER_HOUR, 0, 0, timeZone).getTime());
}
