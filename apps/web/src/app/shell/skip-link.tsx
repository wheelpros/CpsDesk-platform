import type { RefObject } from "react";
import { useTranslation } from "react-i18next";

/** The first stop for the keyboard: past the menu, to the page itself. */
export function SkipLink({ main }: { main: RefObject<HTMLElement | null> }) {
  const { t } = useTranslation();
  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-50 focus:rounded-control focus:bg-brand focus:px-4 focus:py-3 focus:font-bold focus:text-brand-ink"
      onClick={(event) => {
        event.preventDefault();
        main.current?.focus();
        main.current?.scrollIntoView({ block: "start" });
      }}
    >
      {t("shell.skipToContent")}
    </a>
  );
}
