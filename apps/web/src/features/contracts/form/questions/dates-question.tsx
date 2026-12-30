import { useTranslation } from "react-i18next";
import { useContractForm } from "../draft/contract-form-context";
import { CONTRACT_LENGTHS, lastDayAfter } from "../draft/months-later";
import { ChoiceChips } from "../parts/choice-chips";
import { DateFields } from "../parts/date-fields";
import { isMarkedIn } from "../parts/form-part";
import { SectionGroups } from "../parts/section-fields";
import { STEP_SECTIONS } from "../steps/contract-steps";

/** The first and last day, with the usual lengths one press away, then what is delivered when. */
export function DatesQuestion() {
  const { t } = useTranslation();
  const { draft, edit, marked } = useContractForm();
  const { startsOn, endsOn } = draft;
  const length = CONTRACT_LENGTHS.find(
    (months) => startsOn && endsOn === lastDayAfter(startsOn, months),
  );
  return (
    <>
      <DateFields
        startsOn={startsOn}
        endsOn={endsOn}
        onChange={(change) => edit((current) => ({ ...current, ...change }))}
        marked={{
          startsOn: isMarkedIn(marked, "startsOn"),
          endsOn: isMarkedIn(marked, "endsOn"),
        }}
      />
      {startsOn && (
        <ChoiceChips
          label={t("contracts.form.lengthLabel")}
          value={length ?? null}
          onChange={(months) =>
            edit((current) => ({ ...current, endsOn: lastDayAfter(startsOn, months) }))
          }
          chips={CONTRACT_LENGTHS.map((months) => ({
            value: months,
            label: t("contracts.form.months", { count: months }),
          }))}
        />
      )}
      <SectionGroups sections={STEP_SECTIONS.dates} />
    </>
  );
}
