import type { ReactNode } from "react";
import type { ContractStep } from "./contract-steps";
import { StepProgress } from "./step-progress";

interface StepLayoutProps {
  step: ContractStep;
  onStep: (step: ContractStep) => void;
  /** Enter in a field, as Next does. */
  onSubmit: () => void;
  children: ReactNode;
}

/** The bar of questions over the question on show. */
export function StepLayout({ step, onStep, onSubmit, children }: StepLayoutProps) {
  return (
    <div className="grid gap-5 pb-32 tablet:pb-0">
      <StepProgress step={step} onStep={onStep} />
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
