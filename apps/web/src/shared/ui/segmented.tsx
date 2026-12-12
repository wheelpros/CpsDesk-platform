import { useId, type ReactNode } from "react";
import { cn } from "@/shared/lib/cn";
import { FIELD_LABEL } from "./form-field";

interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  /** A small picture above the label, such as the shape it stands for. */
  icon?: ReactNode;
}

interface SegmentedProps<T extends string> {
  label: string;
  /** null while nothing is chosen yet. */
  value: T | null;
  options: readonly SegmentedOption<T>[];
  onChange: (value: T) => void;
  /** For a row whose meaning is plain from where it sits: the label is for screen readers only. */
  hideLabel?: boolean;
}

/** A row of pressed/unpressed buttons for a short, fixed choice, like a toggle group. */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  hideLabel = false,
}: SegmentedProps<T>) {
  const labelId = useId();
  return (
    <div className="grid gap-2">
      <span id={labelId} className={hideLabel ? "sr-only" : FIELD_LABEL}>
        {label}
      </span>
      <div
        role="group"
        aria-labelledby={labelId}
        className="grid auto-cols-fr grid-flow-col gap-0.5 rounded-control bg-tab-track p-1"
      >
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
            className={cn(
              "min-w-0 rounded-lg px-2 text-[13px] font-bold text-tab-ink outline-none focus-visible:ring-3 focus-visible:ring-focus/30",
              option.icon ? "grid justify-items-center gap-1 py-2" : "h-8 truncate",
              value === option.value && "bg-surface text-ink shadow-tab",
            )}
          >
            {option.icon}
            <span className="max-w-full truncate">{option.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
