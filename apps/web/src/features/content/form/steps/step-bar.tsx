import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { POST_STEPS, type PostStep } from "../model/post-steps";

interface StepBarProps {
  current: PostStep;
  /** Steps with a field to fix, marked so the reader can go straight there. */
  failed: readonly PostStep[];
  onStep: (step: PostStep) => void;
}

/** The three steps as numbered buttons. Going back is free; going on checks the steps passed. */
export function StepBar({ current, failed, onStep }: StepBarProps) {
  const { t } = useTranslation();
  const at = POST_STEPS.indexOf(current);
  return (
    <nav aria-label={t("content.steps.label")}>
      <ol className="grid grid-cols-3 gap-2">
        {POST_STEPS.map((step, index) => {
          const isCurrent = step === current;
          const isFailed = failed.includes(step);
          const isPast = index < at;
          return (
            <li key={step} className="min-w-0">
              <button
                type="button"
                onClick={() => onStep(step)}
                aria-current={isCurrent ? "step" : undefined}
                className={cn(
                  "flex w-full min-w-0 items-center gap-2.5 rounded-control border border-line bg-surface px-3 py-2.5 text-start outline-none focus-visible:ring-3 focus-visible:ring-focus/30",
                  isCurrent && "border-brand",
                  isFailed && "border-danger",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "grid size-7 shrink-0 place-items-center rounded-full bg-field text-[13px] font-extrabold tabular-nums",
                    isCurrent && "bg-brand text-brand-ink",
                    isPast && !isFailed && "bg-success-soft text-success",
                    isFailed && "bg-danger-soft text-danger",
                  )}
                >
                  {isPast && !isFailed ? <Check className="size-4" /> : index + 1}
                </span>
                <span className="grid min-w-0">
                  <span className="truncate text-[13px] font-bold">
                    {t(`content.steps.${step}.title`)}
                  </span>
                  <span className="truncate text-xs text-ink-muted max-tablet:hidden">
                    {isFailed ? t("content.steps.needsFix") : t(`content.steps.${step}.audience`)}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
