import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useCan, useSignedInUser } from "@/features/auth/use-session";
import { useConnectedApps } from "@/features/connected-apps/use-connected-apps";
import { ComingSoonPage } from "@/app/coming-soon-page";
import { PageHeader } from "@/shared/ui/page-header";
import { SECTIONS, sectionsFor, type SettingsSection } from "./settings-sections";

/** Settings as a hub: one tile per section the viewer may open. */
export function SettingsHub() {
  const { t } = useTranslation();
  const viewer = useSignedInUser();
  const sections = sectionsFor(
    useCan(),
    useConnectedApps().managed,
    viewer.kind === "staff" && viewer.role === "director",
  );
  if (sections.length === 0) return <ComingSoonPage />;
  return (
    <section>
      <PageHeader title={t("nav.settings")} description={t("settings.subtitle")} />
      <ul className="grid gap-4 tablet:grid-cols-2 xl:grid-cols-3">
        {sections.map((section) => (
          <li key={section}>
            <SectionTile section={section} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function SectionTile({ section }: { section: SettingsSection }) {
  const { t } = useTranslation();
  const { icon: Icon, key } = SECTIONS[section];
  return (
    <Link
      to="/settings/$section"
      params={{ section }}
      className="group flex h-full items-start gap-3.5 rounded-panel bg-surface p-5 shadow-card transition-colors hover:bg-nav-hover focus-visible:outline-2 focus-visible:outline-brand dark:border dark:border-line dark:shadow-none"
    >
      <span className="grid size-10.5 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
        <Icon className="size-5" aria-hidden />
      </span>
      <span className="grid min-w-0 flex-1 gap-1">
        <span className="text-[15px] font-bold">{t(`settings.sections.${key}.title`)}</span>
        <span className="text-[13px] leading-normal text-ink-muted">
          {t(`settings.sections.${key}.description`)}
        </span>
      </span>
      <ChevronRight
        className="mt-0.5 size-4.5 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
        aria-hidden
      />
    </Link>
  );
}
