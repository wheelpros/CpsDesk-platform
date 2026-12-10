import {
  REPORT_ANSWER_MAX_LENGTH,
  REPORT_WORK_STATUSES,
  type ReportWorkStatus,
} from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { FormField } from "@/shared/ui/form-field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { Textarea } from "@/shared/ui/textarea";
import { OptionalTag } from "../common/optional-tag";

interface StatusFieldProps {
  value: ReportWorkStatus;
  onChange: (status: ReportWorkStatus) => void;
}

/** How far the activity is. */
export function StatusField({ value, onChange }: StatusFieldProps) {
  const { t } = useTranslation();
  return (
    <FormField label={t("reports.activity.status")}>
      {({ id }) => (
        <Select value={value} onValueChange={(next) => onChange(next as ReportWorkStatus)}>
          <SelectTrigger id={id} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {REPORT_WORK_STATUSES.map((status) => (
              <SelectItem key={status} value={status}>
                {t(`reports.work.${status}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </FormField>
  );
}

interface OutcomeFieldProps {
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
