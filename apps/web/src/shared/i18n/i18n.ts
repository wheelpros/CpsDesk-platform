import { FALLBACK_LOCALE, isLocale, textDirectionOf, type Locale } from "@cpsdesk/contracts";
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "@/locales/en";
import { browserLocale, navigatorLanguages } from "./initial-locale";
import { loadTexts } from "./load-texts";

const STORAGE_KEY = "cpsdesk.locale";

/** The viewer's saved choice, if browser storage allows one. */
export function savedLocale(): Locale | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return isLocale(value) ? value : null;
  } catch {
    return null;
  }
}

/** The latest language asked for: an earlier one whose texts arrive late must not replace it. */
let wanted: Locale;

/** Downloads a language's texts, and says whether it is still the one wanted once they are here. */
export async function prepareLocale(locale: Locale): Promise<boolean> {
  wanted = locale;
  await loadTexts(locale);
  return wanted === locale;
}

/** Switches language and flips the document direction with it. Fails when its texts can't be downloaded. */
export async function applyLocale(locale: Locale, remember = false) {
  if (!(await prepareLocale(locale))) return;
  await i18n.changeLanguage(locale);
  document.documentElement.lang = locale;
  document.documentElement.dir = textDirectionOf(locale);
  if (!remember) return;
  try {
    localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    // Storage blocked: the choice lasts for this visit only.
  }
}

/** Opens the site in this language, or in English when its texts can't be downloaded. */
export async function openInLocale(locale: Locale) {
  try {
    await applyLocale(locale);
  } catch {
    if (wanted === locale) await applyLocale(FALLBACK_LOCALE);
  }
}

/** A first guess while the agency loads; openAgency settles it with the agency's default. */
export const firstLocale = (): Locale =>
  savedLocale() ?? browserLocale(navigatorLanguages()) ?? FALLBACK_LOCALE;

void i18n.use(initReactI18next).init({
  // English comes with the app; load-texts.ts downloads another language when it is read.
  resources: { en: { translation: en } },
  lng: firstLocale(),
  // A key missing in one language shows its English text rather than the key itself.
  fallbackLng: FALLBACK_LOCALE,
  interpolation: { escapeValue: false },
});

document.documentElement.lang = i18n.language;
document.documentElement.dir = textDirectionOf(i18n.language as Locale);
