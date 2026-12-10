import type { ActivityReport, ReportOptions } from "@cpsdesk/contracts";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { noFileChanges } from "@/shared/ui/files/files-field";
import { useStepNavigation } from "@/shared/ui/form-steps/use-step-navigation";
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
import {
  draftProblems,
  OWN_STEP_FIELDS,
  ownReportForm,
  ownValuesOf,
  type OwnReportValues,
} from "./own-report-values";
import { useSaveOwnReport } from "./use-save-own-report";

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
  const form = useForm<OwnReportValues>({
    resolver: zodResolver(ownReportForm),
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: ownValuesOf(report),
  });
  const [files, setFiles] = useState(noFileChanges);
  const [sending, setSending] = useState(false);
  const { save, isPending, hasSaved, problem } = useSaveOwnReport(report);
  const { failed, goTo, openFirstFailed } = useStepNavigation({
    form,
    steps: OWN_STEPS,
    fieldsOf: OWN_STEP_FIELDS,
    step,
    onStep,
  });
  const { isDirty } = form.formState;
  const unsaved = isDirty || files.add.length > 0 || files.remove.length > 0;

  function saveDraft() {
    const values = form.getValues();
    const problems = draftProblems(values);
    form.clearErrors();
    if (!problems.length) return save({ values, files, send: false });
    problems.forEach(({ field, message }) => form.setError(field, { message }));
    onStep(problems[0]!.field === "title" ? "details" : "activities");
  }

  return (
    <FormProvider {...form}>
      <SteppedForm
        steps={OWN_STEPS}
        step={step}
        failed={failed}
        onStep={goTo}
        onSubmit={() => void form.handleSubmit(() => setSending(true), openFirstFailed)()}
        submitLabel={t("reports.form.sendForReview")}
        cancel={<CancelLink reportId={report?.id} tab="mine" />}
        aside={
          <Button
            type="button"
            variant="secondary"
            onClick={saveDraft}
            disabled={isPending}
            aria-busy={isPending}
          >
            {t("reports.form.saveDraft")}
          </Button>
        }
        problem={problem}
        pending={isPending}
        unsaved={() => unsaved && !hasSaved()}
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
            onFiles={setFiles}
            disabled={isPending}
          />
        </div>
      </SteppedForm>
      <SendDialog
        open={sending}
        onOpenChange={setSending}
        activities={form.getValues("activities")}
        onSend={() =>
          save(
            { values: form.getValues(), files, send: true },
            { onError: () => setSending(false) },
          )
        }
        pending={isPending}
      />
    </FormProvider>
  );
}
