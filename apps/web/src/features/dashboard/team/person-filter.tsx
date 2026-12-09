import type { TeamMember } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { Combobox, type ComboboxOption } from "@/shared/ui/combobox";

interface PersonFilterProps {
  people: readonly TeamMember[];
  value: string | null;
  onChange: (person: string | null) => void;
}

/**
 * Narrows the team's tasks to one person's. "Everyone" comes first and clears
 * it. Sized and marked like the other filter drop-downs, with a search inside.
 */
export function PersonFilter({ people, value, onChange }: PersonFilterProps) {
  const { t } = useTranslation();
  const everyone: ComboboxOption = { value: "", label: t("dashboard.person.everyone") };
  const options = [
    everyone,
    ...people.map((person) => ({
      value: person.userId,
      label: person.name,
      hint: person.role ? t(`roles.${person.role}`) : undefined,
    })),
  ];
  const chosen = options.find((option) => option.value === (value ?? "")) ?? everyone;
  return (
    <Combobox
      options={options}
      placeholder={chosen.label}
      label={t("dashboard.person.label")}
      searchPlaceholder={t("dashboard.person.search")}
      emptyText={t("dashboard.person.empty")}
      onSelect={(option) => onChange(option.value || null)}
      className={cn("w-auto max-w-48 font-bold text-ink", value && "border-brand bg-brand-soft")}
    />
  );
}
