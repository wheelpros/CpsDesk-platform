import { FALLBACK_LOCALE, localeOfTag, type Locale } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";

/** The portal language for i18next's current language tag. */
export const localeOf = (language: string): Locale => localeOfTag(language) ?? FALLBACK_LOCALE;

export function useLocale(): Locale {
  const { i18n } = useTranslation();
  return localeOf(i18n.language);
}
