import { ArrowLeft, ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { formatList } from "@/shared/lib/lists";
import { Button } from "@/shared/ui/button";
import { FormAlert } from "@/shared/ui/form-alert";
import { FormBar } from "@/shared/ui/form-bar";
import { LeaveDialog } from "@/shared/ui/leave-dialog";
import { StepBar, type StepBarItem } from "./step-bar";
import { nextStep, previousStep } from "./steps";

interface SteppedFormProps<S extends string> {
  /** Names the list of steps for screen readers. */
  label: string;
  steps: readonly StepBarItem<S>[];
  step: S;
  /** Steps with a field to fix. */
  failed: readonly S[];
  onStep: (step: S) => void;
  /** Enter in a field, or a button of type submit. */
  onSubmit: () => void;
  /** Stands in for Back on the first step. */
  cancel: ReactNode;
  /** A way to save from any step but the last, beside Next. */
  aside?: ReactNode;
  /** The last step's buttons. */
  finish: ReactNode;
  problem: string | null;
  /** Asked at the moment of leaving. */
  unsaved: () => boolean;
  children: ReactNode;
}

/**
 * The frame of every form split into steps: the numbered steps, what is left
 * to fix, the buttons under them, and the question before leaving unsaved work.
 */
export function SteppedForm<S extends string>(props: SteppedFormProps<S>) {
  const { label, steps, step, failed, onStep, onSubmit, cancel, aside, finish } = props;
  const { t, i18n } = useTranslation();
  const ids = steps.map(({ id }) => id);
  const previous = previousStep(ids, step);
  const next = nextStep(ids, step);
  const failedTitles = steps.filter(({ id }) => failed.includes(id)).map(({ title }) => title);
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
        label={label}
        steps={steps}
        current={step}
        failed={failed}
        needsFixLabel={t("shared.steps.needsFix")}
        onStep={onStep}
      />
      {failedTitles.length > 0 && (
        <FormAlert>
          {t("shared.steps.fix", { steps: formatList(failedTitles, i18n.language) })}
        </FormAlert>
      )}
      {props.children}
      {props.problem && <FormAlert>{props.problem}</FormAlert>}
      <FormBar
        start={
          previous ? (
            <Button type="button" variant="ghost" onClick={() => onStep(previous)}>
              <ArrowLeft aria-hidden className="rtl:-scale-x-100" />
              {t("shared.steps.back")}
            </Button>
          ) : (
            cancel
          )
        }
      >
        {next ? (
          <>
            {aside}
            {/* Its own key: reusing this button as a submit one would let the click that
                opens the last step also submit the form. */}
            <Button key="next" type="button" onClick={() => onStep(next)}>
              {t("shared.steps.next")}
              <ArrowRight aria-hidden className="rtl:-scale-x-100" />
            </Button>
          </>
        ) : (
          finish
        )}
      </FormBar>
      <LeaveDialog when={props.unsaved} />
    </form>
  );
}
