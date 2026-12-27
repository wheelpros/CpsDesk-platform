import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { dateLocaleOf, formatDate } from "@/shared/lib/time/dates";
import { daysAgo } from "@/shared/lib/time/days-ago";

const NAMED_DAYS = ["sales.moment.today", "sales.moment.yesterday"];

/** "Today, 10:42", "Yesterday, 16:05", then the date. */
export function momentLabel(iso: string, language: string, t: TFunction, now = new Date()) {
  const day = NAMED_DAYS[Math.max(0, daysAgo(iso, now))];
  if (!day) return formatDate(iso, language);
  const time = new Intl.DateTimeFormat(dateLocaleOf(language), {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
  return t(day, { time });
}

export function useMomentLabel() {
  const { t, i18n } = useTranslation();
  return (iso: string) => momentLabel(iso, i18n.language, t);
}
