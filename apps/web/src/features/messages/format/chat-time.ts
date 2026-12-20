import type { TFunction } from "i18next";
import { daysAgo } from "@/shared/lib/time/days-ago";
import { dateLocaleOf } from "@/shared/lib/time/dates";

/*
 * Chat times are the reader's own clock, as in any messenger. Arabic keeps
 * Western digits, like the rest of the app.
 */

/** The local calendar day, for grouping messages under a day line. */
export function dayKey(iso: string): string {
  const at = new Date(iso);
  return `${at.getFullYear()}-${at.getMonth() + 1}-${at.getDate()}`;
}

export function clockTime(iso: string, language: string): string {
  return new Intl.DateTimeFormat(dateLocaleOf(language), {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

function shortDate(iso: string, language: string, withYear: boolean): string {
  return new Intl.DateTimeFormat(dateLocaleOf(language), {
    day: "numeric",
    month: "short",
    year: withYear ? "numeric" : undefined,
  }).format(new Date(iso));
}

const isThisYear = (iso: string, now: Date) => new Date(iso).getFullYear() === now.getFullYear();

/** The line between days in a chat: Today, Yesterday, or the date. */
export function dayLabel(iso: string, language: string, t: TFunction, now = new Date()): string {
  const days = daysAgo(iso, now);
  if (days === 0) return t("messages.time.today");
  if (days === 1) return t("messages.time.yesterday");
  return shortDate(iso, language, !isThisYear(iso, now));
}

/** Beside a chat in the list: the time today, then Yesterday, then the date. */
export function listTime(iso: string, language: string, t: TFunction, now = new Date()): string {
  return daysAgo(iso, now) === 0 ? clockTime(iso, language) : dayLabel(iso, language, t, now);
}

/** "last seen today at 14:05", "last seen yesterday at …", "last seen 3 Dec at …". */
export function lastSeen(iso: string, language: string, t: TFunction, now = new Date()): string {
  const time = "\u2066" + clockTime(iso, language) + "\u2069";
  const days = daysAgo(iso, now);
  if (days === 0) return t("messages.presence.seenToday", { time });
  if (days === 1) return t("messages.presence.seenYesterday", { time });
  return t("messages.presence.seenOn", {
    date: shortDate(iso, language, !isThisYear(iso, now)),
    time,
  });
}
