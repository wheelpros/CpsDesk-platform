import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { COMPOSE_STEPS, type ComposeStep } from "./announcement-draft";

/** The three steps as numbered buttons; a later one checks the steps before it. */
export function ComposeSteps({
  current,
  onStep,
}: {
  current: ComposeStep;
  onStep: (step: ComposeStep) => void;
}) {
  const { t } = useTranslation();
  const at = COMPOSE_STEPS.indexOf(current);
  return (
    <nav aria-label={t("announcements.compose.steps")}>
      <ol className="grid grid-cols-3 gap-2">
        {COMPOSE_STEPS.map((step, index) => (
          <li key={step}>
            <button
              type="button"
              onClick={() => onStep(step)}
              aria-current={step === current ? "step" : undefined}
              className={cn(
                "flex w-full items-center gap-2 rounded-control px-2 py-1.5 text-[13px] font-bold text-ink-muted hover:bg-nav-hover",
                step === current && "text-ink",
              )}
            >
              <span
                className={cn(
                  "grid size-6 shrink-0 place-items-center rounded-full border border-line text-xs",
                  index <= at && "border-brand bg-brand text-brand-ink",
                )}
              >
                {index < at ? <Check className="size-3.5" aria-hidden /> : index + 1}
              </span>
              <span className="truncate">{t(`announcements.compose.step.${step}`)}</span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
