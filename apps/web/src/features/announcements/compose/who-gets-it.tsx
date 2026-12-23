import type { AnnouncementAudience, AnnouncementRecipientOption } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { ChoiceCards } from "@/shared/ui/choice-cards";
import { FormField } from "@/shared/ui/form-field";
import { MultiCombobox } from "@/shared/ui/multi-combobox";

export interface ChosenPeople {
  everyone: boolean;
  recipientIds: string[];
}

interface WhoGetsItProps {
  audience: AnnouncementAudience;
  people: ChosenPeople;
  options: readonly AnnouncementRecipientOption[];
  onChange: (change: Partial<ChosenPeople>) => void;
  /** A message key under announcements.compose.errors. */
  error?: string;
}

/** Everyone in the audience, or people picked by name. */
export function WhoGetsIt({ audience, people, options, onChange, error }: WhoGetsItProps) {
  const { t } = useTranslation();
  const label = t(`announcements.compose.pick.${audience}`);
  return (
    <>
      <ChoiceCards<"everyone" | "chosen">
        legend={t("announcements.compose.who")}
        value={people.everyone ? "everyone" : "chosen"}
        onChange={(next) => onChange({ everyone: next === "everyone" })}
        choices={[
          { value: "everyone", label: t("announcements.compose.everyone") },
          { value: "chosen", label: t("announcements.compose.chosen") },
        ]}
      />
      {!people.everyone && (
        <FormField label={label} error={error && t(`announcements.compose.errors.${error}`)}>
          {({ id }) => (
            <MultiCombobox
              id={id}
              options={options.map((option) => ({ value: option.id, label: option.name }))}
              value={people.recipientIds}
              onChange={(recipientIds) => onChange({ recipientIds })}
              label={label}
              placeholder={t("announcements.compose.pickPlaceholder")}
              searchPlaceholder={t("announcements.compose.search")}
              emptyText={t("announcements.compose.nobody")}
              removeLabel={(name) => t("announcements.compose.remove", { name })}
            />
          )}
        </FormField>
      )}
    </>
  );
}
