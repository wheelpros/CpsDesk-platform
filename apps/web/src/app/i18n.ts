import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import type { Locale } from "@cpsdesk/contracts";
import ar from "@/locales/ar.json";
import en from "@/locales/en.json";
import { browserLocale, navigatorLanguages } from "./initial-locale";

const STORAGE_KEY = "cpsdesk.locale";

const directionOf = (locale: Locale) => (locale === "ar" ? "rtl" : "ltr");

/** The viewer's saved choice, if browser storage allows one. */
export function savedLocale(): Locale | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === "ar" || value === "en" ? value : null;
  } catch {
    return null;
  }
}

/** Switches language and flips the document direction with it. */
export async function applyLocale(locale: Locale, remember = false) {
  await i18n.changeLanguage(locale);
  document.documentElement.lang = locale;
  document.documentElement.dir = directionOf(locale);
  if (!remember) return;
  try {
    localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    // Storage blocked: the choice lasts for this visit only.
  }
}

void i18n.use(initReactI18next).init({
  resources: { ar: { translation: ar }, en: { translation: en } },
  // A first guess while the agency loads; AgencyGate settles it with the agency's default.
  lng: savedLocale() ?? browserLocale(navigatorLanguages()) ?? "en",
  fallbackLng: "en",
  interpolation: { escapeValue: false },
});

document.documentElement.lang = i18n.language;
document.documentElement.dir = directionOf(i18n.language as Locale);
