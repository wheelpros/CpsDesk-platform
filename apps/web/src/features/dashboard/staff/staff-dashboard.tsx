import { useTranslation } from "react-i18next";
import { PageHeader } from "@/shared/ui/page-header";
import { MyWorkView } from "./my-work-view";

/** The staff dashboard: what the signed-in person is working on. */
export function StaffDashboard() {
  const { t } = useTranslation();
  return (
    <section>
      <PageHeader title={t("nav.dashboard")} description={t("dashboard.subtitle.mine")} />
      <MyWorkView />
    </section>
  );
}
