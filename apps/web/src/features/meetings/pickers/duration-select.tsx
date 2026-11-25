import { MEETING_DURATIONS } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";

export type Duration = (typeof MEETING_DURATIONS)[number];

export function DurationSelect({
  id,
  value,
  onChange,
}: {
  id: string;
  value: Duration;
  onChange: (value: Duration) => void;
}) {
  const { t } = useTranslation();
  return (
    <Select value={String(value)} onValueChange={(next) => onChange(Number(next) as Duration)}>
      <SelectTrigger id={id}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {MEETING_DURATIONS.map((minutes) => (
          <SelectItem key={minutes} value={String(minutes)}>
            {t("meetings.minutes", { count: minutes })}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
