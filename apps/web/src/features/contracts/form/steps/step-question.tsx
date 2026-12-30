import { useEffect, useRef, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { CONTRACT_STEPS, type ContractStep } from "./contract-steps";

interface StepQuestionProps {
  step: ContractStep;
  children: ReactNode;
}

/** Steps whose answers are cards of their own, so the step itself isn't one. */
const WITHOUT_CARD: readonly ContractStep[] = ["more", "send"];

/** One question and its answers. Moving to another question puts the reader at its title. */
export function StepQuestion({ step, children }: StepQuestionProps) {
  const { t } = useTranslation();
  const title = useRef<HTMLHeadingElement>(null);
  const shown = useRef(step);
  useEffect(() => {
    if (shown.current === step) return;
    shown.current = step;
    window.scrollTo(0, 0);
    title.current?.focus({ preventScroll: true });
  }, [step]);
  return (
    <section
      aria-labelledby="contract-question"
      className={cn(
        "grid content-start gap-1.5",
        !WITHOUT_CARD.includes(step) &&
          "rounded-panel bg-surface px-4.5 py-6 shadow-card dark:border dark:border-line dark:shadow-none tablet:p-8",
      )}
    >
      <p className="text-[13px] text-ink-muted">
        {t("contracts.form.position", {
          number: CONTRACT_STEPS.indexOf(step) + 1,
          total: CONTRACT_STEPS.length,
        })}
      </p>
      <h2
        ref={title}
        id="contract-question"
        tabIndex={-1}
        className="text-2xl leading-tight font-extrabold text-balance outline-none tablet:text-[28px]"
      >
        {t(`contracts.form.steps.${step}.question`)}
      </h2>
      <p className="text-ink-muted">{t(`contracts.form.steps.${step}.help`)}</p>
      <div className="mt-4 grid gap-5">{children}</div>
    </section>
  );
}
