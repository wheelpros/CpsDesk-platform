import { useLocation } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useSignedInUser } from "@/features/auth/use-session";
import { pageAt } from "./shell/navigation";

/**
 * Every menu page has a route from the start; the ones not rebuilt yet show
 * this, under the name the person's own menu gives the page.
 */
export function ComingSoonPage() {
  const { t } = useTranslation();
  const user = useSignedInUser();
  const { pathname } = useLocation();
  const page = pageAt(user, pathname);
  if (!page) return null;

  return (
    <section>
      <h1 className="text-2xl font-extrabold">{t(page.label)}</h1>
      <div className="mt-6 grid place-items-center rounded-panel border border-line bg-surface px-6 py-16 text-center">
        <span className="grid size-14 place-items-center rounded-full bg-brand-soft text-ink">
          <page.icon className="size-6" aria-hidden />
        </span>
        <h2 className="mt-4 text-lg font-bold">{t("comingSoon.title")}</h2>
        <p className="mt-1 max-w-sm text-sm text-ink-muted">{t("comingSoon.body")}</p>
      </div>
    </section>
  );
}
