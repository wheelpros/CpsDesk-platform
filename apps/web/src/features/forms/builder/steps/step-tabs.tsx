import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { useBuilderContext } from "../builder-context";
import type { BuilderStep } from "../checks/checks";

const STEPS = ["details", "questions", "preview"] as const;

/** The three steps. A step is ticked when nothing is left in it, and counts what was found missing. */
export function StepTabs() {
  const { t } = useTranslation();
  const { step, goToStep, checks, outstanding } = useBuilderContext();
  return (
    <ol className="flex gap-1.5 tablet:gap-2">
      {STEPS.map((name, i) => {
        const number = (i + 1) as BuilderStep;
        const missing = outstanding.filter((check) => check.step === number).length;
        const isDone = number < 3 && !checks.some((check) => check.step === number);
        return (
          <li key={name} className="min-w-0 flex-1">
            <button
              type="button"
              aria-current={step === number ? "step" : undefined}
              onClick={() => goToStep(number)}
              className="flex min-h-17.5 w-full flex-col items-center justify-center gap-1.5 rounded-2xl bg-tab-track px-1 py-2 text-[13px] leading-tight font-bold text-tab-ink hover:text-ink aria-[current=step]:bg-[color-mix(in_srgb,var(--tint)_18%,var(--surface))] aria-[current=step]:text-ink tablet:min-h-12.5 tablet:flex-row tablet:gap-2.5 tablet:text-sm"
            >
              <span className="relative">
                <span
                  className={cn(
                    "grid size-7 place-items-center rounded-full bg-surface text-[13px] text-ink tabular-nums",
                    isDone && "bg-success text-on-solid",
                  )}
                >
                  {isDone ? <Check className="size-4" aria-hidden /> : number}
                </span>
                {missing > 0 && <MissingBadge count={missing} />}
              </span>
              {t(`forms.builder.step.${name}`)}
            </button>
          </li>
        );
      })}
    </ol>
  );
}

export function MissingBadge({ count, inline = false }: { count: number; inline?: boolean }) {
  const { t } = useTranslation();
  const label = t("forms.fix.count", { count });
  return (
    <span
      title={label}
      className={cn(
        "grid h-5 min-w-5 place-items-center rounded-full bg-danger px-1 text-[11px] font-bold text-on-solid tabular-nums",
        !inline && "absolute -end-2.5 -top-2",
      )}
    >
      <span aria-hidden>{count}</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}
