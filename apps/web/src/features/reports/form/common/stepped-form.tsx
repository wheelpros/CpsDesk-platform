import { ArrowLeft, ArrowRight, Send } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { formatList } from "@/shared/lib/lists";
import { Button } from "@/shared/ui/button";
import { FormAlert } from "@/shared/ui/form-alert";
import { StepBar } from "@/shared/ui/form-steps/step-bar";
import { nextStep, previousStep } from "@/shared/ui/form-steps/steps";
import { LeaveDialog } from "@/shared/ui/leave-dialog";
import { FormBar } from "../../common/form-bar";
import type { ReportFormStep } from "./report-steps";

interface SteppedFormProps<S extends ReportFormStep> {
  steps: readonly S[];
  step: S;
  failed: readonly S[];
  onStep: (step: S) => void;
  onSubmit: () => void;
  submitLabel: string;
  /** Stands in for Back on the first step. */
  cancel: ReactNode;
  /** A second way to save, such as keeping a draft. */
  aside?: ReactNode;
  problem: string | null;
  pending: boolean;
  /** Asked at the moment of leaving. */
  unsaved: () => boolean;
  children: ReactNode;
}

/** The frame of the report forms: numbered steps, what is left to fix, and the buttons under them. */
export function SteppedForm<S extends ReportFormStep>(props: SteppedFormProps<S>) {
  const { steps, step, failed, onStep, onSubmit, submitLabel, cancel, aside } = props;
  const { t, i18n } = useTranslation();
  const titleOf = (id: S) => t(`reports.form.steps.${id}.title`);
  const previous = previousStep(steps, step);
  const next = nextStep(steps, step);
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
      className="grid gap-5 pb-24 tablet:pb-0"
    >
      <StepBar
        label={t("reports.form.steps.label")}
        steps={steps.map((id) => ({ id, title: titleOf(id) }))}
        current={step}
        failed={failed}
        needsFixLabel={t("reports.form.steps.needsFix")}
        onStep={onStep}
      />
      {failed.length > 0 && (
        <FormAlert>
          {t("reports.form.fixSteps", { steps: formatList(failed.map(titleOf), i18n.language) })}
        </FormAlert>
      )}
      {props.children}
      {props.problem && <FormAlert>{props.problem}</FormAlert>}
      <FormBar
        start={
          previous ? (
            <Button type="button" variant="ghost" onClick={() => onStep(previous)}>
              <ArrowLeft aria-hidden className="rtl:-scale-x-100" />
              {t("reports.form.back")}
            </Button>
          ) : (
            cancel
          )
        }
      >
        {aside}
        {next ? (
          // Its own key: reusing this button as the submit one would let the click that
          // opens the last step also submit the form.
          <Button key="next" type="button" onClick={() => onStep(next)}>
            {t("reports.form.next")}
            <ArrowRight aria-hidden className="rtl:-scale-x-100" />
          </Button>
        ) : (
          <Button key="submit" type="submit" disabled={props.pending} aria-busy={props.pending}>
            <Send aria-hidden className="rtl:-scale-x-100" />
            {submitLabel}
          </Button>
        )}
      </FormBar>
      <LeaveDialog
        when={props.unsaved}
        title={t("reports.form.leave.title")}
        body={t("reports.form.leave.body")}
      />
    </form>
  );
}
