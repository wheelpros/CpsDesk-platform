import { useTranslation } from "react-i18next";
import { ComingSoonPage } from "@/app/coming-soon-page";
import { useCan } from "@/features/auth/use-session";
import { PageHeader } from "@/shared/ui/page-header";
import { TimeZoneCard } from "./time-zone-card";

/** The Director's settings. Other staff have nothing to set here yet. */
export function SettingsPage() {
  const { t } = useTranslation();
  if (!useCan()("settings.manage")) return <ComingSoonPage />;
  return (
    <section className="max-w-215">
      <PageHeader title={t("nav.settings")} description={t("settings.subtitle")} />
      <TimeZoneCard />
    </section>
  );
}
