import { Check } from "lucide-react";
import { cn } from "@/shared/lib/cn";

export interface StepBarItem<S extends string> {
  id: S;
  title: string;
  /** Who the step is for, shown under its title from a tablet up. */
  caption?: string;
}

interface StepBarProps<S extends string> {
  label: string;
  steps: readonly StepBarItem<S>[];
  current: S;
  /** Steps with a field to fix, marked so the reader can go straight there. */
  failed: readonly S[];
  needsFixLabel: string;
  onStep: (step: S) => void;
}

/** A form's steps as numbered buttons across the page. The form decides what moving on checks. */
export function StepBar<S extends string>(props: StepBarProps<S>) {
  const { label, steps, current, failed, needsFixLabel, onStep } = props;
  const at = steps.findIndex((step) => step.id === current);
  return (
    <nav aria-label={label}>
      <ol
        className={cn(
          "grid auto-cols-fr grid-flow-col gap-2",
          steps.length > 3 ? "max-sm:grid-flow-row max-sm:grid-cols-2" : "max-sm:auto-cols-auto",
        )}
      >
        {steps.map((step, index) => {
          const isCurrent = step.id === current;
          const isFailed = failed.includes(step.id);
          const isPast = index < at;
          return (
            <li key={step.id} className="min-w-0">
              <button
                type="button"
                onClick={() => onStep(step.id)}
                aria-current={isCurrent ? "step" : undefined}
                className={cn(
                  "flex h-full w-full min-w-0 items-center gap-2.5 rounded-control border border-line bg-surface px-3 py-2.5 text-start outline-none focus-visible:ring-3 focus-visible:ring-focus",
                  steps.length <= 3
                    ? "max-sm:flex-col max-sm:gap-1 max-sm:px-1 max-sm:text-center"
                    : "max-sm:gap-1.5 max-sm:px-1.5",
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
                <span className="grid min-w-0 hyphens-auto wrap-anywhere">
                  <span className="text-[13px] font-bold">{step.title}</span>
                  {(isFailed || step.caption) && (
                    <span
                      className={cn(
                        "text-xs",
                        isFailed ? "text-danger" : "text-ink-muted max-tablet:hidden",
                      )}
                    >
                      {isFailed ? needsFixLabel : step.caption}
                    </span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
