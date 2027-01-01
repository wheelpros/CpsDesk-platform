import type { ReactNode } from "react";
import type { ContractStep } from "./contract-steps";
import { StepProgress } from "./step-progress";

interface StepLayoutProps {
  step: ContractStep;
  onStep: (step: ContractStep) => void;
  /** The questions that still miss an answer. */
  unfinished?: readonly ContractStep[];
  /** Enter in a field, as Next does. */
  onSubmit: () => void;
  children: ReactNode;
}

/** The bar of questions over the question on show. */
export function StepLayout({ step, onStep, unfinished, onSubmit, children }: StepLayoutProps) {
  return (
    <div className="grid gap-5 pb-32 tablet:pb-0">
      <StepProgress step={step} onStep={onStep} unfinished={unfinished} />
      <form
        noValidate
        className="grid min-w-0 gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        {children}
      </form>
    </div>
  );
}
