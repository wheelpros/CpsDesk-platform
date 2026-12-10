import type { ActivityReport } from "@cpsdesk/contracts";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "@tanstack/react-router";
import { Check, Undo2 } from "lucide-react";
import { FormProvider, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { FormAlert } from "@/shared/ui/form-alert";
import { LeaveDialog } from "@/shared/ui/leave-dialog";
import { FormBar } from "../../common/form-bar";
import { ReportLayout } from "../page/report-layout";
import { ReadDay } from "../read/read-day";
import { ReviewActivities } from "./review-activities";
import { ReviewNote } from "./review-note";
import { changesAsked, reviewForm, reviewValuesOf, type ReviewValues } from "./review-values";
import { useFinishReview } from "./use-finish-review";

/** A report waiting for the viewer's review. One button finishes it, or sends it back. */
export function ReviewReport({ report }: { report: ActivityReport }) {
  const { t } = useTranslation();
  const navigate = useNavigate({ from: "/activity-reports/$id" });
  const form = useForm<ReviewValues>({
    resolver: zodResolver(reviewForm),
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: reviewValuesOf(report),
  });
  const { finish, isPending, problem } = useFinishReview(report);
  const { isDirty } = form.formState;
  const verdicts = form.watch("verdicts");
  const changes = changesAsked({ verdicts });
  const showActivities = () => void navigate({ search: {}, replace: true });

  return (
    <FormProvider {...form}>
      <ReportLayout
        report={report}
        activities={
          <div className="grid gap-4">
            <ReviewActivities activities={report.activities} />
            <ReviewNote />
          </div>
        }
        endOfDay={<ReadDay report={report} />}
        footer={
          <>
            {problem && <FormAlert>{problem}</FormAlert>}
            <FormBar
              start={
                <span className="text-[13px] text-ink-muted">
                  {changes
                    ? t("reports.review.tally", { changes, approved: verdicts.length - changes })
                    : t("reports.review.allApproved")}
                </span>
              }
            >
              <Button
                onClick={form.handleSubmit((values) => finish(values), showActivities)}
                disabled={isPending}
                aria-busy={isPending}
              >
                {changes ? (
                  <Undo2 aria-hidden className="rtl:-scale-x-100" />
                ) : (
                  <Check aria-hidden />
                )}
                {t(changes ? "reports.review.sendBack" : "reports.review.finish")}
              </Button>
            </FormBar>
          </>
        }
      />
      <LeaveDialog
        when={() => isDirty}
        title={t("reports.review.leave.title")}
        body={t("reports.review.leave.body")}
      />
    </FormProvider>
  );
}
