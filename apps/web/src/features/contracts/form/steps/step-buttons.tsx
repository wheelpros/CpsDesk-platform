import { ArrowLeft, ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { FormBar } from "@/shared/ui/form-bar";
import { nextStep, previousStep } from "@/shared/ui/form-steps/steps";
import { CONTRACT_STEPS, type ContractStep } from "./contract-steps";

interface StepButtonsProps {
  step: ContractStep;
  onStep: (step: ContractStep) => void;
  onNext: () => void;
  /** Next was pressed with something missing, so moving on anyway is offered. */
  canSkip: boolean;
  isMoving?: boolean;
  /** Stands in for Back on the first question. */
  close: ReactNode;
  /** Whether what was typed is saved. */
  status?: ReactNode;
  /** The last question's button. */
  finish: ReactNode;
}

export function StepButtons(props: StepButtonsProps) {
  const { step, onStep, onNext, canSkip, isMoving, close, status, finish } = props;
  const { t } = useTranslation();
  const previous = previousStep(CONTRACT_STEPS, step);
  const next = nextStep(CONTRACT_STEPS, step);
  return (
    <FormBar
      className="max-tablet:flex-wrap"
      start={
        <>
          {previous ? (
            <Button type="button" variant="ghost" onClick={() => onStep(previous)}>
              <ArrowLeft aria-hidden className="rtl:-scale-x-100" />
              {t("shared.steps.back")}
            </Button>
          ) : (
            close
          )}
          {status}
        </>
      }
    >
      {next && canSkip && (
        <Button type="button" variant="ghost" onClick={() => onStep(next)}>
          {t("contracts.form.skip")}
        </Button>
      )}
      {next ? (
        <Button key="next" type="button" onClick={onNext} disabled={isMoving} aria-busy={isMoving}>
          {t("shared.steps.next")}
          <ArrowRight aria-hidden className="rtl:-scale-x-100" />
        </Button>
      ) : (
        finish
      )}
    </FormBar>
  );
}
