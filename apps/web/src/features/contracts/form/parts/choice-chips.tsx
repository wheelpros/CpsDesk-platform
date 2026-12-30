import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

interface Chip<T extends string | number> {
  value: T;
  label: ReactNode;
}

interface ChoiceChipsProps<T extends string | number> {
  /** Names the group for screen readers, where no label is shown over it. */
  label?: string;
  labelledBy?: string;
  chips: readonly Chip<T>[];
  /** null while none of them fits what is written. */
  value: T | null;
  onChange: (value: T) => void;
}

/** A few quick answers as round buttons, that wrap where the row is short. */
export function ChoiceChips<T extends string | number>(props: ChoiceChipsProps<T>) {
  const { label, labelledBy, chips, value, onChange } = props;
  return (
    <div
      role="group"
      aria-label={label}
      aria-labelledby={labelledBy}
      className="flex flex-wrap gap-2"
    >
      {chips.map((chip) => (
        <button
          key={chip.value}
          type="button"
          aria-pressed={chip.value === value}
          onClick={() => onChange(chip.value)}
          className={cn(
            "min-h-11 rounded-full border border-field-line bg-surface px-4 text-sm font-bold outline-none hover:bg-nav-hover focus-visible:ring-3 focus-visible:ring-focus/30",
            chip.value === value && "border-brand bg-brand text-brand-ink hover:bg-brand",
          )}
        >
          {chip.label}
        </button>
      ))}
    </div>
  );
}
