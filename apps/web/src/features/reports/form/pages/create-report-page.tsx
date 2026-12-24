import { useNavigate, useSearch } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useFreshSteps } from "@/shared/ui/form-steps/use-fresh-steps";
import { PageHeader } from "@/shared/ui/page-header";
import { OWN_STEPS, stepIn, type OwnStep } from "../common/report-steps";
import { OwnReportForm } from "../own/own-report-form";
import { WithOptions } from "./with-options";

export function CreateReportPage() {
  const { t } = useTranslation();
  const { step } = useSearch({ from: "/app/activity-reports/new" });
  const navigate = useNavigate();
  const steps = useFreshSteps<OwnStep>(
    "details",
    stepIn(OWN_STEPS, step),
    (next) => void navigate({ to: "/activity-reports/new", search: { step: next }, replace: true }),
  );
  return (
    <section>
      <PageHeader
        title={t("reports.create")}
        description={t("reports.form.createSubtitle")}
        back={{ to: "/activity-reports", label: t("reports.back.mine") }}
      />
      <WithOptions right="createOwn">
        {(options) => <OwnReportForm options={options} {...steps} />}
      </WithOptions>
    </section>
  );
}
