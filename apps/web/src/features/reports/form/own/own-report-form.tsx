import type { ActivityReport, ReportOptions } from "@cpsdesk/contracts";
import { useState } from "react";
import { FormProvider } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { ActivityList } from "../../activities/editor/activity-list";
import { BringUnfinished } from "../../activities/editor/bring-unfinished";
import { LoadTemplate } from "../../activities/editor/load-template";
import { SendDialog } from "../../common/send-dialog";
import { withSaved } from "../../people/choices";
import { CancelLink } from "../common/cancel-link";
import { ReportStepHeading } from "../common/report-step-heading";
import { OWN_STEPS, type OwnStep } from "../common/report-steps";
import { SteppedForm } from "../common/stepped-form";
import { OwnDayStep } from "./own-day-step";
import { OwnDetailsStep } from "./own-details-step";
import { useOwnReportForm } from "./use-own-report-form";

interface OwnReportFormProps {
  options: ReportOptions;
  /** The draft being edited. */
  report?: ActivityReport;
  step: OwnStep;
  onStep: (step: OwnStep) => void;
}

/** Someone's own report in three steps, kept as a draft from any of them or sent from the last. */
export function OwnReportForm({ options, report, step, onStep }: OwnReportFormProps) {
  const { t } = useTranslation();
  const { form, files, isPending, ...own } = useOwnReportForm({ report, step, onStep });
  const [sending, setSending] = useState(false);

  return (
    <FormProvider {...form}>
      <SteppedForm
        steps={OWN_STEPS}
        step={step}
        failed={own.failed}
        onStep={own.goTo}
        onSubmit={() => own.whenComplete(() => setSending(true))}
        submitLabel={t("reports.form.sendForReview")}
        cancel={<CancelLink reportId={report?.id} tab="mine" />}
        aside={
          <Button
            type="button"
            variant="secondary"
            onClick={own.saveDraft}
            disabled={isPending}
            aria-busy={isPending}
          >
            {t("reports.form.saveDraft")}
          </Button>
        }
        problem={own.problem}
        pending={isPending}
        unsaved={own.unsaved}
      >
        <div hidden={step !== "details"}>
          <OwnDetailsStep
            reviewers={withSaved(
              options.reviewers,
              report?.reviewers ?? [],
              t("reports.formerMember"),
            )}
          />
        </div>
        <div hidden={step !== "activities"}>
          <ActivityList
            withWork
            heading={<ReportStepHeading form="own" step="activities" />}
            tools={(add) => (
              <>
                <LoadTemplate onLoad={add} />
                <BringUnfinished onLoad={add} />
              </>
            )}
          />
        </div>
        <div hidden={step !== "endOfDay"}>
          <OwnDayStep
            existing={report?.files ?? []}
            files={files}
            onFiles={own.setFiles}
            disabled={isPending}
          />
        </div>
      </SteppedForm>
      <SendDialog
        open={sending}
        onOpenChange={setSending}
        activities={form.getValues("activities")}
        onSend={() => own.send(() => setSending(false))}
        pending={isPending}
      />
    </FormProvider>
  );
}
