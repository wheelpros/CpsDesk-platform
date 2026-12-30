import { REPORT_ANSWER_MAX_LENGTH } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { FormField } from "@/shared/ui/form-field";
import { Textarea } from "@/shared/ui/textarea";
import { OptionalTag } from "@/shared/ui/optional-tag";

export interface OutcomeFieldProps {
  value: string;
  onChange: (outcome: string) => void;
  onBlur?: () => void;
}

/** What came of the activity. */
export function OutcomeField({ value, onChange, onBlur }: OutcomeFieldProps) {
  const { t } = useTranslation();
  return (
    <FormField label={t("reports.activity.outcome")} aside={<OptionalTag />}>
      {({ id }) => (
        <Textarea
          id={id}
          dir="auto"
          rows={3}
          maxLength={REPORT_ANSWER_MAX_LENGTH}
          placeholder={t("reports.activity.outcomePlaceholder")}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
        />
      )}
    </FormField>
  );
}
