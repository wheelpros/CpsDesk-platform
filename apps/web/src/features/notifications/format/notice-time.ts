import { daysAgo } from "@/shared/lib/time/days-ago";
import { dateLocaleOf, formatDay } from "@/shared/lib/time/dates";

export type NoticeDay = "today" | "yesterday" | "earlier";

/** Which group a notice sits under on the page. */
export function noticeDay(iso: string, now = new Date()): NoticeDay {
  const days = daysAgo(iso, now);
  if (days <= 0) return "today";
  return days === 1 ? "yesterday" : "earlier";
}

/**
 * Beside a notice: "5 min ago" today, the time yesterday, the date before
 * that. Arabic keeps Western digits, like the rest of the app.
 */
export function noticeTime(iso: string, language: string, now = new Date()): string {
  const locale = dateLocaleOf(language);
  const day = noticeDay(iso, now);
  if (day === "today") {
    const minutes = Math.max(0, Math.round((now.getTime() - Date.parse(iso)) / 60_000));
    const relative = new Intl.RelativeTimeFormat(locale, { numeric: "auto", style: "short" });
    return minutes < 60
      ? relative.format(-minutes, "minute")
      : relative.format(-Math.floor(minutes / 60), "hour");
  }
  const options: Intl.DateTimeFormatOptions =
    day === "yesterday"
      ? { hour: "2-digit", minute: "2-digit" }
      : { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" };
  return new Intl.DateTimeFormat(locale, options).format(new Date(iso));
}

/** A meeting's time in its own time zone, as the sentence says it. */
export function meetingWhen(params: Record<string, string | number>, language: string): string {
  if (typeof params.startsAt !== "string") return "";
  return new Intl.DateTimeFormat(dateLocaleOf(language), {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: typeof params.timeZone === "string" ? params.timeZone : undefined,
  }).format(new Date(params.startsAt));
}

/** What a sentence says about when: the last day of a contract, or a meeting's time. */
export const noticeWhen = (params: Record<string, string | number>, language: string): string =>
  typeof params.endsOn === "string"
    ? formatDay(params.endsOn, language)
    : meetingWhen(params, language);
