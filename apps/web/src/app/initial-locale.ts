import type { Locale } from "@cpsdesk/contracts";

/** The first of the browser's preferred languages that the app speaks, if any. */
export function browserLocale(languages: readonly string[]): Locale | null {
  for (const language of languages) {
    const primary = language.toLowerCase().split("-")[0];
    if (primary === "ar" || primary === "en") return primary;
  }
  return null;
}

/**
 * A language the viewer picked wins; otherwise the browser's own preference,
 * so visitors read the portal in the language they use every day; the
 * agency's default only covers browsers set to a language we don't offer.
 */
export function initialLocale(
  saved: Locale | null,
  languages: readonly string[],
  agencyDefault: Locale,
): Locale {
  return saved ?? browserLocale(languages) ?? agencyDefault;
}

/** navigator.languages, falling back to navigator.language on older browsers. */
export const navigatorLanguages = (): readonly string[] =>
  navigator.languages?.length ? navigator.languages : [navigator.language];
