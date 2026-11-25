import { useId } from "react";
import type { FilterOption } from "@/shared/ui/filter-select";

interface FilterChipsProps<V extends string> {
  legend: string;
  options: readonly FilterOption<V>[];
  value: V | null;
  onChange: (value: V | null) => void;
  /** The first chip, which turns the filter off. Sorting has none. */
  allLabel?: string;
}

/** The phone's filters: a set of radio buttons drawn as chips. */
export function FilterChips<V extends string>({
  legend,
  options,
  value,
  onChange,
  allLabel,
}: FilterChipsProps<V>) {
  const name = useId();
  const choices = [
    ...(allLabel ? [{ value: null, label: allLabel, count: undefined }] : []),
    ...options,
  ];
  return (
    <fieldset>
      <legend className="mb-2 text-[13px] font-bold text-ink-muted">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {choices.map((choice) => (
          <label
            key={choice.value ?? "all"}
            className="inline-flex min-h-10.5 cursor-pointer items-center gap-1.5 rounded-full border border-field-line px-3.5 text-[13px] font-bold has-checked:border-brand has-checked:bg-brand has-checked:text-brand-ink has-focus-visible:ring-3 has-focus-visible:ring-brand/30"
          >
            <input
              type="radio"
              name={name}
              checked={value === choice.value}
              onChange={() => onChange(choice.value)}
              className="sr-only"
            />
            {choice.label}
            {choice.count !== undefined && (
              <span className="font-normal tabular-nums">{choice.count}</span>
            )}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
