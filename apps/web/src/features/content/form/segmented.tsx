import { useId } from "react";
import { cn } from "@/shared/lib/cn";

interface SegmentedProps<T extends string> {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}

/** A row of pressed/unpressed buttons for a short, fixed choice, like a toggle group. */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: SegmentedProps<T>) {
  const labelId = useId();
  return (
    <div className="grid gap-2">
      <span id={labelId} className="text-[13px]">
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
              "h-8 min-w-0 truncate rounded-lg px-2 text-[13px] font-bold text-tab-ink outline-none focus-visible:ring-3 focus-visible:ring-focus/30",
              value === option.value && "bg-surface text-ink shadow-tab",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
