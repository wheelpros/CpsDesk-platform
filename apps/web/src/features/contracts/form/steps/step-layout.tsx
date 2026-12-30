import type { ReactNode } from "react";
import type { ContractStep } from "./contract-steps";
import { StepProgress } from "./step-progress";

interface StepLayoutProps {
  step: ContractStep;
  onStep: (step: ContractStep) => void;
  /** Enter in a field, as Next does. */
  onSubmit: () => void;
  /** The contract so far, on wide screens. */
  aside?: ReactNode;
  children: ReactNode;
}

/** The bar of questions, the question on show, and the contract so far beside it. */
export function StepLayout({ step, onStep, onSubmit, aside, children }: StepLayoutProps) {
  return (
    <div className="grid gap-5 pb-32 tablet:pb-0">
      <StepProgress step={step} onStep={onStep} />
      <div className="grid items-start gap-5.5 xl:grid-cols-[minmax(0,1fr)_18rem]">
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
        {aside}
      </div>
    </div>
  );
}
