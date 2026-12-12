import { useNavigate, useSearch } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { PageHeader } from "@/shared/ui/page-header";
import { REQUEST_STEPS, stepIn } from "../common/report-steps";
import { RequestForm } from "../request/request-form";
import { WithOptions } from "./with-options";

export function RequestReportPage() {
  const { t } = useTranslation();
  const { step } = useSearch({ from: "/app/activity-reports/request" });
  const navigate = useNavigate();
  return (
    <section>
      <PageHeader
        title={t("reports.request")}
        description={t("reports.form.requestSubtitle")}
        back={{ to: "/activity-reports", search: { tab: "team" }, label: t("reports.back.team") }}
      />
      <WithOptions right="request">
        {(options) => (
          <RequestForm
            options={options}
            step={stepIn(REQUEST_STEPS, step)}
            onStep={(next) =>
              void navigate({
                to: "/activity-reports/request",
                search: { step: next },
                replace: true,
              })
            }
          />
        )}
      </WithOptions>
    </section>
  );
}
