import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { dateLocaleOf, formatDate } from "@/shared/lib/time/dates";
import { daysAgo } from "@/shared/lib/time/days-ago";

const NAMED_DAYS = ["sales.requests.today", "sales.requests.yesterday"];

/** "Today, 10:42", "Yesterday, 16:05", then the date. */
export function receivedLabel(iso: string, language: string, t: TFunction, now = new Date()) {
  const day = NAMED_DAYS[Math.max(0, daysAgo(iso, now))];
  if (!day) return formatDate(iso, language);
  const time = new Intl.DateTimeFormat(dateLocaleOf(language), {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
  return t(day, { time });
}

export function useReceivedLabel() {
  const { t, i18n } = useTranslation();
  return (iso: string) => receivedLabel(iso, i18n.language, t);
}
