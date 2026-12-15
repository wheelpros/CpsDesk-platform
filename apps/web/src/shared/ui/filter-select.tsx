import { cn } from "@/shared/lib/cn";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select";

export interface FilterOption<V extends string> {
  value: V;
  label: string;
  count?: number;
}

/** Radix has no empty value, so "no filter" needs a word of its own. */
const ALL = "all";

interface FilterSelectProps<V extends string> {
  label: string;
  options: readonly FilterOption<V>[];
  value: V | null;
  onChange: (value: V | null) => void;
  /** The first choice, which turns the filter off. Sorting has none. */
  allLabel?: string;
  placeholder?: string;
  className?: string;
}

/** One drop-down of the filter row. Its trigger names the filter until something is chosen. */
export function FilterSelect<V extends string>({
  label,
  options,
  value,
  onChange,
  allLabel,
  placeholder = label,
  className,
}: FilterSelectProps<V>) {
  const chosen = options.find((option) => option.value === value);
  return (
    <Select
      value={value ?? ALL}
      onValueChange={(next) => onChange(next === ALL ? null : (next as V))}
    >
      <SelectTrigger
        aria-label={label}
        className={cn(
          "w-auto bg-surface font-bold",
          allLabel && chosen && "border-brand bg-brand-soft",
          className,
        )}
      >
        <SelectValue>{chosen?.label ?? placeholder}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {allLabel && <SelectItem value={ALL}>{allLabel}</SelectItem>}
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
            {option.count !== undefined && (
              <span className="ms-2 text-ink-muted tabular-nums">{option.count}</span>
            )}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
