import { Navigate, useParams } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useCan } from "@/features/auth/use-session";
import { LoadFailure } from "@/shared/ui/load-failure";
import { PageHeader } from "@/shared/ui/page-header";
import { BrandingSection } from "../branding/branding-section";
import { DepartmentsSection } from "../departments/departments-section";
import { GeneralSection } from "../general/general-section";
import { PermissionsSection } from "../permissions/permissions-section";
import { SlidesSection } from "../slides/slides-section";
import { StaffSection } from "../staff/staff-section";
import { isSettingsSection, SECTIONS, type SettingsSection } from "./settings-sections";

const CONTENT: Record<SettingsSection, () => ReactNode> = {
  general: GeneralSection,
  branding: BrandingSection,
  "sign-in": SlidesSection,
  staff: StaffSection,
  permissions: PermissionsSection,
  departments: DepartmentsSection,
};

/** One section of Settings, under a back button to the hub. */
export function SettingsSectionPage() {
  const { t } = useTranslation();
  const { section } = useParams({ from: "/app/settings/$section" });
  const can = useCan();
  if (!isSettingsSection(section)) return <Navigate to="/settings" replace />;
  const { key, permission } = SECTIONS[section];
  const Content = CONTENT[section];
  return (
    <section className="max-w-260">
      <PageHeader
        title={t(`settings.sections.${key}.title`)}
        description={t(`settings.sections.${key}.description`)}
        back={{ to: "/settings", label: t("settings.backToSettings") }}
      />
      {can(permission) ? <Content /> : <LoadFailure status={403} />}
    </section>
  );
}
