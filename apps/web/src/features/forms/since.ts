import type { TFunction } from "i18next";

const DAY_MS = 24 * 60 * 60 * 1000;

const startOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

/** Calendar days between two moments, as the reader's own clock counts them. */
export function daysSince(iso: string, now = new Date()): number {
  return Math.max(0, Math.round((startOfDay(now) - startOfDay(new Date(iso))) / DAY_MS));
}

/** "today", "1 day", "12 days". */
export function sinceText(iso: string, t: TFunction, now?: Date): string {
  const days = daysSince(iso, now);
  return days === 0 ? t("forms.since.today") : t("forms.since.days", { count: days });
}
