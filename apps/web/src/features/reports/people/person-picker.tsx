import { useTranslation } from "react-i18next";
import { Combobox } from "@/shared/ui/combobox";
import type { Choice } from "./choices";

interface PersonPickerProps {
  id?: string;
  label: string;
  /** The trigger's text while there is someone left to add; the label otherwise. */
  placeholder?: string;
  choices: readonly Choice[];
  chosen: readonly string[];
  limit: number;
  onAdd: (id: string) => void;
  describedBy?: string;
  invalid?: boolean;
  className?: string;
}

/** Adds one person at a time, from those not chosen yet. */
export function PersonPicker(props: PersonPickerProps) {
  const {
    id,
    label,
    placeholder = label,
    choices,
    chosen,
    limit,
    onAdd,
    describedBy,
    invalid,
    className,
  } = props;
  const { t } = useTranslation();
  const left = choices.filter((choice) => !chosen.includes(choice.id));
  return (
    <Combobox
      id={id}
      options={left.map((person) => ({
        value: person.id,
        label: person.name,
        hint: person.role ? t(`roles.${person.role}`) : undefined,
      }))}
      placeholder={left.length ? placeholder : t("reports.form.everyoneAdded")}
      label={label}
      searchPlaceholder={t("reports.filters.searchPeople")}
      emptyText={t("reports.filters.noPeople")}
      onSelect={(option) => onAdd(option.value)}
      disabled={!left.length || chosen.length >= limit}
      describedBy={describedBy}
      invalid={invalid}
      required
      className={className}
    />
  );
}
