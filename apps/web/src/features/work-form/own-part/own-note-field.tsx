import { WORK_NOTE_MAX_LENGTH } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { FormField } from "@/shared/ui/form-field";
import { Textarea } from "@/shared/ui/textarea";

interface OwnNoteFieldProps {
  value: string;
  onChange: (note: string) => void;
  disabled: boolean;
}

/** What someone wants the team to know about their part. */
export function OwnNoteField({ value, onChange, disabled }: OwnNoteFieldProps) {
  const { t } = useTranslation();
  return (
    <FormField label={t("workInputs.myNote")} help={t("workInputs.myNoteHelp")}>
      {({ id, describedBy, placeholder }) => (
        <Textarea
          id={id}
          dir="auto"
          rows={3}
          maxLength={WORK_NOTE_MAX_LENGTH}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          disabled={disabled}
          aria-describedby={describedBy}
          placeholder={placeholder}
        />
      )}
    </FormField>
  );
}
