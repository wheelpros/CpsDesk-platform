import { useTranslation } from "react-i18next";

/*
 * Dates follow the reading language: "2 Sept 2026" in English, Arabic month
 * names in Arabic. Arabic keeps Western digits, as the original portal did.
 */
export function dateLocaleOf(language: string): string {
  return language.startsWith("ar") ? "ar-EG-u-nu-latn" : "en-GB";
}

export function formatDate(iso: string, language: string): string {
  return new Intl.DateTimeFormat(dateLocaleOf(language), {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

export function useFormatDate(): (iso: string) => string {
  const { i18n } = useTranslation();
  return (iso) => formatDate(iso, i18n.language);
}
