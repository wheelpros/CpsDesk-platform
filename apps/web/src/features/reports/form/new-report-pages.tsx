import type { ReportOptions } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useSearch } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { LoadFailure } from "@/shared/ui/load-failure";
import { PageHeader } from "@/shared/ui/page-header";
import { Skeleton } from "@/shared/ui/skeleton";
import { reportOptionsQuery } from "../reports-queries";
import { OWN_STEPS, REQUEST_STEPS, stepIn } from "./common/report-steps";
import { OwnReportForm } from "./own/own-report-form";
import { RequestForm } from "./request/request-form";

export function CreateReportPage() {
  const { t } = useTranslation();
  const { step } = useSearch({ from: "/app/activity-reports/new" });
  const navigate = useNavigate();
  return (
    <section>
      <PageHeader
        title={t("reports.create")}
        description={t("reports.form.createSubtitle")}
        back={{ to: "/activity-reports", label: t("reports.back.mine") }}
      />
      <WithOptions right="createOwn">
        {(options) => (
          <OwnReportForm
            options={options}
            step={stepIn(OWN_STEPS, step)}
            onStep={(next) =>
              void navigate({ to: "/activity-reports/new", search: { step: next }, replace: true })
            }
          />
        )}
      </WithOptions>
    </section>
  );
}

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

interface WithOptionsProps {
  right: keyof ReportOptions["can"];
  children: (options: ReportOptions) => ReactNode;
}

/** A form once its choices are in, for those allowed to use it. */
function WithOptions({ right, children }: WithOptionsProps) {
  const options = useQuery(reportOptionsQuery);
  if (options.data) {
    return options.data.can[right] ? children(options.data) : <LoadFailure status={403} />;
  }
  if (options.isError) return <LoadFailure error={options.error} />;
  return <Skeleton className="h-96 rounded-panel" />;
}
