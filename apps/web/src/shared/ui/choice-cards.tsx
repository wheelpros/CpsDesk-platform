import { useId } from "react";
import { cn } from "@/shared/lib/cn";
import { Badge } from "./badge";

interface Choice<T extends string> {
  value: T;
  label: string;
  hint?: string;
  /** A word beside the label, such as "Recommended". */
  tag?: string;
  disabled?: boolean;
}

interface ChoiceCardsProps<T extends string> {
  legend: string;
  /** null while nothing is chosen yet. */
  value: T | null;
  onChange: (value: T) => void;
  choices: readonly Choice<T>[];
  /** Stacked instead of side by side, for longer choices. */
  columns?: 1 | 2;
}

/** A small set of radio buttons drawn as side-by-side cards, each with an optional line under it. */
export function ChoiceCards<T extends string>({
  legend,
  value,
  onChange,
  choices,
  columns = 2,
}: ChoiceCardsProps<T>) {
  const name = useId();
  return (
    <fieldset className="grid gap-1.5">
      <legend className="mb-1.5 text-[13px] font-bold">{legend}</legend>
      <div className={cn("grid gap-2", columns === 2 && "tablet:grid-cols-2")}>
        {choices.map((choice) => (
          <label
            key={choice.value}
            className={cn(
              "group flex cursor-pointer items-start gap-2.5 rounded-xl border border-field-line p-3 has-checked:border-brand has-checked:bg-brand-soft has-focus-visible:ring-3 has-focus-visible:ring-brand/30",
              choice.disabled && "cursor-not-allowed opacity-50",
            )}
          >
            <input
              type="radio"
              name={name}
              value={choice.value}
              checked={value === choice.value}
              disabled={choice.disabled}
              onChange={() => onChange(choice.value)}
              className="mt-0.5 accent-brand"
            />
            <span className="grid gap-0.5">
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] font-bold">
                {choice.label}
                {choice.tag && (
                  <Badge variant="success" size="sm">
                    {choice.tag}
                  </Badge>
                )}
              </span>
              {choice.hint && (
                <span className="text-xs text-ink-muted group-has-checked:text-ink">
                  {choice.hint}
                </span>
              )}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
