import { REPORT_ANSWER_MAX_LENGTH, REPORT_CHALLENGE_PRIORITIES } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { FormField } from "@/shared/ui/form-field";
import { Segmented } from "@/shared/ui/segmented";
import { Textarea } from "@/shared/ui/textarea";
import { OptionalTag } from "@/shared/ui/optional-tag";
import { DAY_QUESTIONS, type DayValues } from "./day-values";

interface DayFieldsProps {
  value: DayValues;
  onChange: (change: Partial<DayValues>) => void;
  onBlur?: () => void;
  priorityError?: string;
}

/** The end-of-day answers. The priority shows once a challenge is written. */
export function DayFields({ value, onChange, onBlur, priorityError }: DayFieldsProps) {
  const { t } = useTranslation();
  return (
    <>
      {DAY_QUESTIONS.map((question) => (
        <FormField key={question} label={t(`reports.day.${question}`)} aside={<OptionalTag />}>
          {({ id }) => (
            <Textarea
              id={id}
              dir="auto"
              rows={3}
              maxLength={REPORT_ANSWER_MAX_LENGTH}
              placeholder={t(`reports.day.${question}Placeholder`)}
              value={value[question]}
              onChange={(event) => onChange({ [question]: event.target.value })}
              onBlur={onBlur}
            />
          )}
        </FormField>
      ))}
      {value.challenges.trim() && (
        <div className="max-w-sm">
          <Segmented
            label={t("reports.day.priority")}
            value={value.challengePriority}
            options={REPORT_CHALLENGE_PRIORITIES.map((level) => ({
              value: level,
              label: t(`reports.day.level.${level}`),
            }))}
            onChange={(challengePriority) => onChange({ challengePriority })}
          />
          {priorityError && (
            <p role="alert" className="mt-1.5 text-[13px] text-danger">
              {priorityError}
            </p>
          )}
        </div>
      )}
    </>
  );
}
