import type { Locale } from "@cpsdesk/contracts";
import { applyLocale } from "../i18n/i18n";
import { useLocale } from "../i18n/current-locale";
import { runViewTransition } from "../theme/view-transition";

/** The reading language, and a switch that slides the page over to another and remembers it. */
export function useLanguage(): [Locale, (locale: Locale) => void] {
  const locale = useLocale();
  const switchLanguage = (next: Locale) => {
    if (next === locale) return;
    runViewTransition(
      async () => {
        await applyLocale(next, true);
        // Let React commit the new language before the browser takes the new snapshot.
        await new Promise((resolve) => setTimeout(resolve, 0));
      },
      { kind: "language" },
    );
  };
  return [locale, switchLanguage];
}
