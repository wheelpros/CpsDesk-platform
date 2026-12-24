import type { AnnouncementAudience } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ChoiceCards } from "@/shared/ui/choice-cards";
import { announcementRecipientsQuery } from "../announcements-api";
import type { AnnouncementDraft, DraftErrors } from "./announcement-draft";
import { WhoGetsIt } from "./who-gets-it";

interface StepProps {
  draft: AnnouncementDraft;
  onChange: (change: Partial<AnnouncementDraft>) => void;
  errors: DraftErrors;
}

/** The team or clients, then everyone or people picked by name. */
export function AudienceStep({ draft, onChange, errors }: StepProps) {
  const { t } = useTranslation();
  const options = useQuery(announcementRecipientsQuery(draft.audience));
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
      <WhoGetsIt
        audience={draft.audience}
        people={draft}
        options={options.data?.items ?? []}
        onChange={onChange}
        error={errors.recipients}
      />
    </div>
  );
}

export type { StepProps };
