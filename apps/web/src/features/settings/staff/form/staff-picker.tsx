import { Ban, Network } from "lucide-react";
import { Combobox, type ComboboxOption } from "@/shared/ui/combobox";
import { FormField } from "@/shared/ui/form-field";

interface Choice {
  id: string;
  name: string;
  hint?: string;
}

interface StaffPickerProps {
  label: string;
  noneLabel: string;
  search: string;
  empty: string;
  choices: readonly Choice[];
  /** What the person has now, which may no longer be offered (an archived department). */
  current: Choice | null;
  value: string | null;
  onChange: (value: string | null) => void;
  hint?: string;
  /** People get their initial; records an icon. */
  people?: boolean;
}

const NONE = "";

/** A searchable choice of one department or person, or none. */
export function StaffPicker({
  label,
  noneLabel,
  search,
  empty,
  choices,
  current,
  value,
  onChange,
  hint,
  people,
}: StaffPickerProps) {
  const listed =
    current && !choices.some((choice) => choice.id === current.id)
      ? [current, ...choices]
      : choices;
  const options: ComboboxOption[] = [
    { value: NONE, label: noneLabel, icon: Ban },
    ...listed.map((choice) => ({
      value: choice.id,
      label: choice.name,
      hint: choice.hint,
      icon: people ? undefined : Network,
    })),
  ];
  const picked = listed.find((choice) => choice.id === value);
  return (
    <FormField label={label} hint={hint}>
      {({ id, describedBy }) => (
        <Combobox
          id={id}
          label={`${label}: ${picked?.name ?? noneLabel}`}
          placeholder={picked?.name ?? noneLabel}
          searchPlaceholder={search}
          emptyText={empty}
          options={options}
          onSelect={(option) => onChange(option.value === NONE ? null : option.value)}
          describedBy={describedBy}
          className={picked ? "text-ink" : undefined}
        />
      )}
    </FormField>
  );
}
