import type { Locale } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { applyLocale, prepareLocale } from "../i18n/i18n";
import { useLocale } from "../i18n/current-locale";
import { runViewTransition } from "../theme/view-transition";
import { toast } from "../ui/sonner";

/** The reading language, and a switch that slides the page over to another and remembers it. */
export function useLanguage(): [Locale, (locale: Locale) => void] {
  const { t } = useTranslation();
  const locale = useLocale();
  const switchLanguage = (next: Locale) => {
    // The browser freezes the page during a transition, so the download comes before it.
    prepareLocale(next).then(
      (isWanted) => isWanted && next !== locale && slideTo(next),
      () => toast.error(t("errors.network")),
    );
  };
  return [locale, switchLanguage];
}

const slideTo = (locale: Locale) =>
  runViewTransition(
    async () => {
      await applyLocale(locale, true);
      // Let React commit the new language before the browser takes the new snapshot.
      await new Promise((resolve) => setTimeout(resolve, 0));
    },
    { kind: "language" },
  );
