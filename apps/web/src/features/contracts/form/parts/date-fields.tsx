import type { ContractDraft } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { addDays } from "@/shared/calendar/calendar-range";
import { DatePicker } from "@/shared/ui/date-picker";
import { FormField } from "@/shared/ui/form-field";
import { FormPart } from "./form-part";

type Dates = Pick<ContractDraft, "startsOn" | "endsOn">;

interface DateFieldsProps extends Dates {
  onChange: (change: Partial<Dates>) => void;
  marked: { startsOn: boolean; endsOn: boolean };
}

/** The first and last day, side by side. */
export function DateFields({ startsOn, endsOn, onChange, marked }: DateFieldsProps) {
  const { t } = useTranslation();
  const isBackwards = Boolean(startsOn && endsOn && endsOn <= startsOn);
  const problems = {
    startsOn: t("contracts.form.pickDate"),
    endsOn: t(isBackwards ? "contracts.form.endBeforeStart" : "contracts.form.pickDate"),
  };
  const day = (key: keyof Dates, value: string | null, min?: string) => (
    <FormPart part={key}>
      <FormField label={t(`contracts.${key}`)} error={marked[key] ? problems[key] : undefined}>
        {({ id, describedBy, isInvalid }) => (
          <DatePicker
            id={id}
            value={value ?? ""}
            onChange={(next) => onChange({ [key]: next || null })}
            placeholder={t("contracts.form.pickDate")}
            min={min}
            invalid={isInvalid}
            describedBy={describedBy}
          />
        )}
      </FormField>
    </FormPart>
  );
  return (
    <div className="grid gap-4 tablet:grid-cols-2">
      {day("startsOn", startsOn)}
      {day("endsOn", endsOn, startsOn ? addDays(startsOn, 1) : undefined)}
    </div>
  );
}
