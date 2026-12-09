import { INTL_LOCALES } from "@cpsdesk/contracts";
import { localeOf } from "@/shared/i18n/current-locale";

/** "a, b and c" in English, "a وb وc" in Arabic, so no Latin comma lands in an Arabic sentence. */
export function formatList(items: readonly string[], language: string): string {
  return new Intl.ListFormat(INTL_LOCALES[localeOf(language)], { type: "conjunction" }).format(
    items,
  );
}
