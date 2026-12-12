import { useTranslation } from "react-i18next";
import { PageHeader } from "@/shared/ui/page-header";
import { TimeZoneCard } from "./general/time-zone-card";

/** The Director's settings. */
export function SettingsPage() {
  const { t } = useTranslation();
  return (
    <section className="max-w-215">
      <PageHeader title={t("nav.settings")} description={t("settings.subtitle")} />
      <TimeZoneCard />
    </section>
  );
}
