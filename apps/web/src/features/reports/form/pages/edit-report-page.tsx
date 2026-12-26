import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { TO_EDIT } from "@/shared/lib/to-edit";
import { LoadFailure } from "@/shared/ui/load-failure";
import { PageHeader } from "@/shared/ui/page-header";
import { Skeleton } from "@/shared/ui/skeleton";
import { reportOptionsQuery, reportQuery } from "../../reports-queries";
import { OWN_STEPS, REQUEST_STEPS, stepIn, type ReportFormStep } from "../common/report-steps";
import { OwnReportForm } from "../own/own-report-form";
import { RequestForm } from "../request/request-form";

/** An own draft opens in the form it was written in; a requested report opens its plan. */
export function EditReportPage() {
  const { t } = useTranslation();
  const { id } = useParams({ from: "/app/activity-reports/$id/edit" });
  const { step } = useSearch({ from: "/app/activity-reports/$id/edit" });
  const navigate = useNavigate();
  const options = useQuery(reportOptionsQuery);
  const report = useQuery({ ...reportQuery(id), ...TO_EDIT });

  const failed = (!options.data && options.error) || report.error;
  if (failed) return <LoadFailure error={failed} />;
  if (!options.data || !report.data || !report.isFetchedAfterMount) {
    return <Skeleton className="h-96 rounded-panel" />;
  }
  if (!report.data.can.edit) return <LoadFailure status={403} />;

  const isOwn = !report.data.requestedBy;
  const form = {
    options: options.data,
    report: report.data,
    onStep: (next: ReportFormStep) =>
      void navigate({
        to: "/activity-reports/$id/edit",
        params: { id },
        search: { step: next },
        replace: true,
      }),
  };
  return (
    <section>
      <PageHeader
        title={t("reports.form.editTitle")}
        description={t(isOwn ? "reports.form.createSubtitle" : "reports.form.editPlanSubtitle")}
        back={{
          to: "/activity-reports/$id",
          params: { id },
          label: t("reports.form.backToReport"),
        }}
      />
      {isOwn ? (
        <OwnReportForm {...form} step={stepIn(OWN_STEPS, step)} />
      ) : (
        <RequestForm {...form} step={stepIn(REQUEST_STEPS, step)} />
      )}
    </section>
  );
}
