import { REPORT_REVIEWER_LIMIT } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { FormField } from "@/shared/ui/form-field";
import { chosenFrom, type Choice } from "./choices";
import { PersonPicker } from "./person-picker";
import { PersonRows } from "./person-rows";

interface ReviewersFieldProps {
  choices: readonly Choice[];
  value: readonly string[];
  onChange: (ids: string[]) => void;
  error?: string;
}

/** Who reviews a report: the people chosen as rows, then the picker. */
export function ReviewersField({ choices, value, onChange, error }: ReviewersFieldProps) {
  const { t } = useTranslation();
  const chosen = chosenFrom(choices, value);
  return (
    <FormField
      label={t("reports.form.reviewers")}
      help={t("reports.form.reviewersHint")}
      error={error}
    >
      {({ id, describedBy, placeholder, isInvalid }) => (
        <div className="grid gap-3">
          {chosen.length > 0 ? (
            <PersonRows
              people={chosen}
              onRemove={(removed) => onChange(value.filter((person) => person !== removed))}
            />
          ) : (
            <p className="rounded-xl border border-dashed border-field-line px-4 py-5 text-center text-[13px] text-ink-muted">
              {t("reports.form.noReviewers")}
            </p>
          )}
          <PersonPicker
            id={id}
            label={t("reports.form.addReviewer")}
            placeholder={placeholder}
            choices={choices}
            chosen={value}
            limit={REPORT_REVIEWER_LIMIT}
            onAdd={(added) => onChange([...value, added])}
            describedBy={describedBy}
            invalid={isInvalid}
            className="tablet:w-80"
          />
        </div>
      )}
    </FormField>
  );
}
