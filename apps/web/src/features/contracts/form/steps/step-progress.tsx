import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { CONTRACT_STEPS, type ContractStep } from "./contract-steps";

interface StepProgressProps {
  step: ContractStep;
  onStep: (step: ContractStep) => void;
  /** Passed without every answer, so not shown as done. */
  unfinished?: readonly ContractStep[];
}

/** How far along the questions are. Each piece of the bar opens its question. */
export function StepProgress({ step, onStep, unfinished = [] }: StepProgressProps) {
  const { t } = useTranslation();
  const at = CONTRACT_STEPS.indexOf(step);
  return (
    <nav aria-label={t("contracts.form.stepsLabel")}>
      <ol className="flex gap-1.5">
        {CONTRACT_STEPS.map((each, index) => (
          <li key={each} className="flex-1">
            <button
              type="button"
              onClick={() => onStep(each)}
              aria-current={each === step ? "step" : undefined}
              aria-label={`${index + 1}. ${t(`contracts.form.steps.${each}.question`)}`}
              className="group grid h-8 w-full items-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-focus/30"
            >
              <span
                className={cn(
                  "h-1.5 rounded-full bg-field-line transition-colors group-hover:bg-ink-faint",
                  index < at && !unfinished.includes(each) && "bg-success",
                  index === at && "bg-brand group-hover:bg-brand",
                )}
              />
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
