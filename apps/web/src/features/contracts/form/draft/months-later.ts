import { dateToDay, dayToDate } from "@/shared/ui/date-picker";

/** Lengths offered beside the dates, in months. */
export const CONTRACT_LENGTHS = [3, 6, 12] as const;

/** The last day of a contract that runs this many months: the day before it would start again. */
export function lastDayAfter(startsOn: string, months: number): string {
  const start = dayToDate(startsOn);
  const again = new Date(start);
  again.setMonth(start.getMonth() + months);
  // A month without that day would run into the next one, so its own last day is the end.
  const isShorterMonth = again.getDate() !== start.getDate();
  again.setDate(isShorterMonth ? 0 : again.getDate() - 1);
  return dateToDay(again);
}
