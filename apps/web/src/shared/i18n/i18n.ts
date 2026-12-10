import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { FALLBACK_LOCALE, isLocale, textDirectionOf, type Locale } from "@cpsdesk/contracts";
import ar from "@/locales/ar";
import de from "@/locales/de";
import en from "@/locales/en";
import es from "@/locales/es";
import fr from "@/locales/fr";
import it from "@/locales/it";
import { browserLocale, navigatorLanguages } from "./initial-locale";

const STORAGE_KEY = "cpsdesk.locale";

const RESOURCES: Record<Locale, { translation: object }> = {
  en: { translation: en },
  ar: { translation: ar },
  fr: { translation: fr },
  de: { translation: de },
  es: { translation: es },
  it: { translation: it },
};

/** The viewer's saved choice, if browser storage allows one. */
export function savedLocale(): Locale | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return isLocale(value) ? value : null;
  } catch {
    return null;
  }
}

/** Switches language and flips the document direction with it. */
export async function applyLocale(locale: Locale, remember = false) {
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

void i18n.use(initReactI18next).init({
  resources: RESOURCES,
  // A first guess while the agency loads; AgencyGate settles it with the agency's default.
  lng: savedLocale() ?? browserLocale(navigatorLanguages()) ?? FALLBACK_LOCALE,
  // A key missing in one language shows its English text rather than the key itself.
  fallbackLng: FALLBACK_LOCALE,
  interpolation: { escapeValue: false },
});

document.documentElement.lang = i18n.language;
document.documentElement.dir = textDirectionOf(i18n.language as Locale);
