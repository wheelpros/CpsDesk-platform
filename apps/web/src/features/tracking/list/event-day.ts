import { daysAgo } from "@/shared/lib/time/days-ago";
import { dateLocaleOf } from "@/shared/lib/time/dates";

/** The local calendar day an event falls on, YYYY-MM-DD, to group the list by. */
export function dayKeyOf(iso: string): string {
  const at = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`;
}

/** "today", "yesterday", or the full date, such as "Monday 7 December 2026". */
export function dayHeading(iso: string, language: string, now = new Date()) {
  const days = daysAgo(iso, now);
  if (days <= 0) return { relative: "today" as const };
  if (days === 1) return { relative: "yesterday" as const };
  const date = new Intl.DateTimeFormat(dateLocaleOf(language), {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(iso));
  return { date };
}

/** The clock time beside an event. Arabic keeps Western digits, like the rest of the app. */
export function eventTime(iso: string, language: string): string {
  return new Intl.DateTimeFormat(dateLocaleOf(language), {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}
