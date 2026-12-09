import type { AnnouncementAudience } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ChoiceCards } from "@/shared/ui/choice-cards";
import { FormField } from "@/shared/ui/form-field";
import { MultiCombobox } from "@/shared/ui/multi-combobox";
import { announcementRecipientsQuery } from "../announcements-api";
import type { AnnouncementDraft, DraftErrors } from "./announcement-draft";

interface StepProps {
  draft: AnnouncementDraft;
  onChange: (change: Partial<AnnouncementDraft>) => void;
  errors: DraftErrors;
}

/** The team or clients, then everyone or people picked by name. */
export function AudienceStep({ draft, onChange, errors }: StepProps) {
  const { t } = useTranslation();
  const options = useQuery(announcementRecipientsQuery(draft.audience));
  const scope = draft.everyone ? "everyone" : "chosen";
  return (
    <div className="grid gap-5">
      <ChoiceCards<AnnouncementAudience>
        legend={t("announcements.compose.audience")}
        value={draft.audience}
        onChange={(audience) => onChange({ audience, recipientIds: [] })}
        choices={[
          {
            value: "team",
            label: t("announcements.compose.team"),
            hint: t("announcements.compose.teamHint"),
          },
          {
            value: "clients",
            label: t("announcements.compose.clients"),
            hint: t("announcements.compose.clientsHint"),
          },
        ]}
      />
      <ChoiceCards<"everyone" | "chosen">
        legend={t("announcements.compose.who")}
        value={scope}
        onChange={(next) => onChange({ everyone: next === "everyone" })}
        choices={[
          { value: "everyone", label: t("announcements.compose.everyone") },
          { value: "chosen", label: t("announcements.compose.chosen") },
        ]}
      />
      {!draft.everyone && (
        <FormField
          label={t(`announcements.compose.pick.${draft.audience}`)}
          error={errors.recipients && t(`announcements.compose.errors.${errors.recipients}`)}
        >
          {({ id }) => (
            <MultiCombobox
              id={id}
              options={(options.data?.items ?? []).map((item) => ({
                value: item.id,
                label: item.name,
              }))}
              value={draft.recipientIds}
              onChange={(recipientIds) => onChange({ recipientIds })}
              label={t(`announcements.compose.pick.${draft.audience}`)}
              placeholder={t("announcements.compose.pickPlaceholder")}
              searchPlaceholder={t("announcements.compose.search")}
              emptyText={t("announcements.compose.nobody")}
              removeLabel={(name) => t("announcements.compose.remove", { name })}
            />
          )}
        </FormField>
      )}
    </div>
  );
}

export type { StepProps };
