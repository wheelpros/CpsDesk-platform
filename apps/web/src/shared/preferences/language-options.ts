import type { Locale } from "@cpsdesk/contracts";

/**
 * Each language names itself, so the people who need it can read it. The
 * short code labels the compact switch on the signed-out pages.
 */
export const LANGUAGE_OPTIONS: { value: Locale; short: string; name: string }[] = [
  { value: "en", short: "EN", name: "English" },
  { value: "ar", short: "عربي", name: "العربية" },
  { value: "fr", short: "FR", name: "Français" },
  { value: "de", short: "DE", name: "Deutsch" },
  { value: "es", short: "ES", name: "Español" },
  { value: "it", short: "IT", name: "Italiano" },
];

export const languageOption = (locale: Locale) =>
  LANGUAGE_OPTIONS.find((option) => option.value === locale) ?? LANGUAGE_OPTIONS[0]!;
