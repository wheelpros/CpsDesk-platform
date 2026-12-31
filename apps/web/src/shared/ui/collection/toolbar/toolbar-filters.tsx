import type { ReactNode } from "react";
import { FilterSelect, type FilterOption } from "@/shared/ui/filter-select";
import { FilterChips } from "@/shared/ui/filters/filter-chips";

/** One filter as the toolbar shows it: in the row on a wide screen, and in the pop-up on a phone. */
export interface ToolbarFilter {
  key: string;
  wide: ReactNode;
  phone: ReactNode;
}

interface ChoiceFilter<V extends string> {
  key: string;
  label: string;
  /** The first choice, which turns the filter off. Sorting has none. */
  allLabel?: string;
  options: readonly FilterOption<V>[];
  value: V | null;
  onChange: (value: V | null) => void;
}

/** A few fixed choices: a drop-down, or chips on a phone. */
export function choiceFilter<V extends string>({
  key,
  label,
  ...choice
}: ChoiceFilter<V>): ToolbarFilter {
  return {
    key,
    wide: <FilterSelect label={label} {...choice} />,
    phone: <FilterChips legend={label} {...choice} />,
  };
}

/** A control of its own, such as a searchable list of clients. */
export const controlFilter = (key: string, label: string, control: ReactNode): ToolbarFilter => ({
  key,
  wide: control,
  phone: (
    <div className="grid gap-2">
      <span className="text-[13px] font-bold text-ink-muted">{label}</span>
      <div className="flex gap-2">{control}</div>
    </div>
  ),
});
