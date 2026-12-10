import { REPORT_WORK_STATUSES, type ReportWorkStatus } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { FormField } from "@/shared/ui/form-field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";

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
