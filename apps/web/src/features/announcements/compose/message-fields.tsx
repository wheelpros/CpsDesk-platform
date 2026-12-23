import { ANNOUNCEMENT_BODY_MAX_LENGTH, ANNOUNCEMENT_TITLE_MAX_LENGTH } from "@cpsdesk/contracts";
import type { ComponentProps } from "react";
import { useTranslation } from "react-i18next";
import { DatePicker } from "@/shared/ui/date-picker";
import { FormField } from "@/shared/ui/form-field";
import { ImagePicker } from "@/shared/ui/image-picker";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import type { AnnouncementMessage, DraftErrors } from "./announcement-draft";

interface MessageFieldsProps {
  message: AnnouncementMessage;
  onChange: (change: Partial<AnnouncementMessage>) => void;
  errors: DraftErrors;
  picture: Pick<ComponentProps<typeof ImagePicker>, "currentUrl" | "change" | "onChange">;
}

/** The title, message, optional date and picture, for a new announcement or one already sent. */
export function MessageFields({ message, onChange, errors, picture }: MessageFieldsProps) {
  const { t } = useTranslation();
  const error = (key?: string) => key && t(`announcements.compose.errors.${key}`);
  return (
    <div className="grid gap-5">
      <FormField label={t("announcements.compose.title")} error={error(errors.title)}>
        {({ id, describedBy, isInvalid }) => (
          <Input
            id={id}
            dir="auto"
            value={message.title}
            maxLength={ANNOUNCEMENT_TITLE_MAX_LENGTH}
            aria-invalid={isInvalid || undefined}
            aria-describedby={describedBy}
            onChange={(event) => onChange({ title: event.target.value })}
          />
        )}
      </FormField>
      <FormField label={t("announcements.compose.body")} error={error(errors.body)}>
        {({ id, describedBy, isInvalid }) => (
          <Textarea
            id={id}
            dir="auto"
            rows={5}
            value={message.body}
            maxLength={ANNOUNCEMENT_BODY_MAX_LENGTH}
            aria-invalid={isInvalid || undefined}
            aria-describedby={describedBy}
            onChange={(event) => onChange({ body: event.target.value })}
          />
        )}
      </FormField>
      <FormField
        label={t("announcements.compose.eventDate")}
        hint={t("announcements.compose.optional")}
      >
        {({ id, describedBy }) => (
          <DatePicker
            id={id}
            value={message.eventDate ?? ""}
            onChange={(day) => onChange({ eventDate: day || null })}
            placeholder={t("announcements.compose.pickDate")}
            clearLabel={t("announcements.compose.clearDate")}
            describedBy={describedBy}
          />
        )}
      </FormField>
      <ImagePicker label={t("announcements.compose.image")} {...picture} />
    </div>
  );
}
