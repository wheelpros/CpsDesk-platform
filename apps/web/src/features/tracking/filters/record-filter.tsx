import { type ComboboxOption, Combobox } from "@/shared/ui/combobox";
import { cn } from "@/shared/lib/cn";

interface RecordFilterProps {
  label: string;
  anyLabel: string;
  searchLabel: string;
  emptyText: string;
  options: readonly ComboboxOption[];
  value: string | undefined;
  onChange: (value: string | undefined) => void;
}

/** A searchable person or client filter. Its trigger shows the choice, or names the filter. */
export function RecordFilter({
  label,
  anyLabel,
  options,
  value,
  onChange,
  ...text
}: RecordFilterProps) {
  const chosen = options.find((option) => option.value === value);
  return (
    <Combobox
      label={label}
      placeholder={chosen?.label ?? label}
      searchPlaceholder={text.searchLabel}
      emptyText={text.emptyText}
      options={[{ value: "", label: anyLabel }, ...options]}
      onSelect={(option) => onChange(option.value || undefined)}
      className={cn(
        "font-bold text-ink tablet:w-auto tablet:max-w-52",
        chosen && "border-brand bg-brand-soft",
      )}
    />
  );
}
