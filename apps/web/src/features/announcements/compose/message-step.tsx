import { ANNOUNCEMENT_BODY_MAX_LENGTH, ANNOUNCEMENT_TITLE_MAX_LENGTH } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { DatePicker } from "@/shared/ui/date-picker";
import { FormField } from "@/shared/ui/form-field";
import { ImagePicker } from "@/shared/ui/image-picker";
import { Input } from "@/shared/ui/input";
import { SwitchRow } from "@/shared/ui/switch-row";
import { Textarea } from "@/shared/ui/textarea";
import type { StepProps } from "./audience-step";

/** The title and message, an optional date and picture, and whether to email it too. */
export function MessageStep({ draft, onChange, errors }: StepProps) {
  const { t } = useTranslation();
  const error = (key?: string) => key && t(`announcements.compose.errors.${key}`);
  return (
    <div className="grid gap-5">
      <FormField label={t("announcements.compose.title")} error={error(errors.title)}>
        {({ id, describedBy, isInvalid }) => (
          <Input
            id={id}
            dir="auto"
            value={draft.title}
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
            value={draft.body}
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
            value={draft.eventDate ?? ""}
            onChange={(day) => onChange({ eventDate: day || null })}
            placeholder={t("announcements.compose.pickDate")}
            clearLabel={t("announcements.compose.clearDate")}
            describedBy={describedBy}
          />
        )}
      </FormField>
      <ImagePicker
        label={t("announcements.compose.image")}
        currentUrl={null}
        change={draft.image ? { file: draft.image } : null}
        onChange={(change) => onChange({ image: change && "file" in change ? change.file : null })}
      />
      <SwitchRow
        label={t("announcements.compose.email")}
        hint={t("announcements.compose.emailHint")}
        checked={draft.email}
        onChange={(email) => onChange({ email })}
      />
    </div>
  );
}
