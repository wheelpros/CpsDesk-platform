import { useNavigate, useSearch } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useFreshSteps } from "@/shared/ui/form-steps/use-fresh-steps";
import { PageHeader } from "@/shared/ui/page-header";
import { REQUEST_STEPS, stepIn, type RequestStep } from "../common/report-steps";
import { RequestForm } from "../request/request-form";
import { WithOptions } from "./with-options";

export function RequestReportPage() {
  const { t } = useTranslation();
  const { step } = useSearch({ from: "/app/activity-reports/request" });
  const navigate = useNavigate();
  const steps = useFreshSteps<RequestStep>(
    "details",
    stepIn(REQUEST_STEPS, step),
    (next) =>
      void navigate({ to: "/activity-reports/request", search: { step: next }, replace: true }),
  );
  return (
    <section>
      <PageHeader
        title={t("reports.request")}
        description={t("reports.form.requestSubtitle")}
        back={{ to: "/activity-reports", search: { tab: "team" }, label: t("reports.back.team") }}
      />
      <WithOptions right="request">
        {(options) => <RequestForm options={options} {...steps} />}
      </WithOptions>
    </section>
  );
}
