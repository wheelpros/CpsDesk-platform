import { useTranslation } from "react-i18next";
import { INTL_LOCALES } from "@cpsdesk/contracts";
import { localeOf } from "@/shared/i18n/current-locale";

/*
 * Dates follow the reading language: "2 Sept 2026" in English, "2 sept. 2026"
 * in French, Arabic month names in Arabic. Arabic keeps Western digits, as
 * the original portal did.
 */
export function dateLocaleOf(language: string): string {
  return INTL_LOCALES[localeOf(language)];
}

export function formatDate(iso: string, language: string): string {
  return new Intl.DateTimeFormat(dateLocaleOf(language), {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

/** The day and the time, on the reader's own clock or in the zone given. */
export function formatDateTime(iso: string, language: string, timeZone?: string): string {
  return new Intl.DateTimeFormat(dateLocaleOf(language), {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone,
  }).format(new Date(iso));
}

export function useFormatDate(): (iso: string) => string {
  const { i18n } = useTranslation();
  return (iso) => formatDate(iso, i18n.language);
}

/** A calendar day, YYYY-MM-DD: the same day whatever time zone the reader is in. */
export const formatDay = (day: string, language: string): string =>
  formatDate(`${day}T12:00:00`, language);

export function useFormatDay(): (day: string) => string {
  const { i18n } = useTranslation();
  return (day) => formatDay(day, i18n.language);
}
