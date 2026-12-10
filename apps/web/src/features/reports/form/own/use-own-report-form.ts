import type { ActivityReport } from "@cpsdesk/contracts";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { noFileChanges } from "@/shared/ui/files/files-field";
import { useStepNavigation } from "@/shared/ui/form-steps/use-step-navigation";
import { OWN_STEPS, type OwnStep } from "../common/report-steps";
import {
  draftProblems,
  OWN_STEP_FIELDS,
  ownReportForm,
  ownValuesOf,
  type OwnReportValues,
} from "./own-report-values";
import { useSaveOwnReport } from "./save/use-save-own-report";

interface OwnReportFormOptions {
  report?: ActivityReport;
  step: OwnStep;
  onStep: (step: OwnStep) => void;
}

/** The own report's values, files and steps, and the two ways to save them. */
export function useOwnReportForm({ report, step, onStep }: OwnReportFormOptions) {
  const form = useForm<OwnReportValues>({
    resolver: zodResolver(ownReportForm),
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: ownValuesOf(report),
  });
  const [files, setFiles] = useState(noFileChanges);
  const { save, isPending, hasSaved, problem } = useSaveOwnReport(report);
  const { failed, goTo, openFirstFailed } = useStepNavigation({
    form,
    steps: OWN_STEPS,
    fieldsOf: OWN_STEP_FIELDS,
    step,
    onStep,
  });
  const { isDirty } = form.formState;
  const hasChanges = isDirty || files.add.length > 0 || files.remove.length > 0;

  function saveDraft() {
    const values = form.getValues();
    const problems = draftProblems(values);
    form.clearErrors();
    if (!problems.length) return save({ values, files, send: false });
    problems.forEach(({ field, message }) => form.setError(field, { message }));
    onStep(problems[0]!.field === "title" ? "details" : "activities");
  }

  return {
    form,
    files,
    setFiles,
    failed,
    goTo,
    saveDraft,
    /** Moves to the first step with a problem, or goes on to `next`. */
    whenComplete: (next: () => void) => void form.handleSubmit(next, openFirstFailed)(),
    send: (onError: () => void) =>
      save({ values: form.getValues(), files, send: true }, { onError }),
    isPending,
    problem,
    unsaved: () => hasChanges && !hasSaved(),
  };
}
