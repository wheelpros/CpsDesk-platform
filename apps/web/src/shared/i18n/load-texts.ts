import type { Locale } from "@cpsdesk/contracts";
import i18n from "i18next";

/** Every language but English, which comes with the app. */
const FILES: Record<Exclude<Locale, "en">, () => Promise<{ default: object }>> = {
  ar: () => import("@/locales/ar"),
  de: () => import("@/locales/de"),
  es: () => import("@/locales/es"),
  fr: () => import("@/locales/fr"),
  it: () => import("@/locales/it"),
};

/** Downloads a language's texts, once. */
export async function loadTexts(locale: Locale) {
  if (locale === "en" || i18n.hasResourceBundle(locale, "translation")) return;
  const texts = await FILES[locale]();
  i18n.addResourceBundle(locale, "translation", texts.default);
}
