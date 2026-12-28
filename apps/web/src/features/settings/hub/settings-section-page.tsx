import { Navigate, useParams } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useCan, useSignedInUser } from "@/features/auth/use-session";
import { useConnectedApps } from "@/features/connected-apps/use-connected-apps";
import { LoadFailure } from "@/shared/ui/load-failure";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { PageHeader } from "@/shared/ui/page-header";
import { BrandingSection } from "../branding/branding-section";
import { ConnectedAppsSection } from "../connected-apps/connected-apps-section";
import { DemoLinksSection } from "../demo-links/demo-links-section";
import { DepartmentsSection } from "../departments/departments-section";
import { GeneralSection } from "../general/general-section";
import { PermissionsSection } from "../permissions/permissions-section";
import { SlidesSection } from "../slides/slides-section";
import { StaffSection } from "../staff/staff-section";
import {
  isSectionOpen,
  isSettingsSection,
  SECTIONS,
  type SettingsSection,
} from "./settings-sections";
import { useSiteOffers } from "./use-site-offers";

const CONTENT: Record<SettingsSection, () => ReactNode> = {
  general: GeneralSection,
  branding: BrandingSection,
  "sign-in": SlidesSection,
  staff: StaffSection,
  permissions: PermissionsSection,
  departments: DepartmentsSection,
  "connected-apps": ConnectedAppsSection,
  "demo-links": DemoLinksSection,
};

/** One section of Settings, under a back button to the hub. */
export function SettingsSectionPage() {
  const { t } = useTranslation();
  const { section } = useParams({ from: "/app/settings/$section" });
  const can = useCan();
  const apps = useConnectedApps();
  const offers = useSiteOffers();
  const { kind } = useSignedInUser();
  // These sections are the agency's: a client's Settings is one page.
  if (kind === "client" || !isSettingsSection(section)) return <Navigate to="/settings" replace />;
  const { key } = SECTIONS[section];
  const Content = CONTENT[section];
  const waiting = section === "connected-apps" && apps.pending;
  return (
    <section>
      <PageHeader
        title={t(`settings.sections.${key}.title`)}
        description={t(`settings.sections.${key}.description`)}
        back={{ to: "/settings", label: t("settings.backToSettings") }}
      />
      {waiting ? (
        <LoadingRows />
      ) : isSectionOpen(section, can, offers) ? (
        <Content />
      ) : (
        <LoadFailure status={403} />
      )}
    </section>
  );
}
