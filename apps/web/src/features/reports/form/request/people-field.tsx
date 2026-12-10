import { REPORT_PEOPLE_LIMIT, type ReportOptions } from "@cpsdesk/contracts";
import { useFormContext } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useErrorOf } from "@/shared/hooks/use-error-of";
import { FormField } from "@/shared/ui/form-field";
import { PersonPicker } from "../../people/person-picker";
import type { RequestValues } from "./request-values";

export interface PeopleFieldProps {
  people: ReportOptions["people"];
  value: readonly string[];
  onAdd: (id: string) => void;
}

export function PeopleField({ people, value, onAdd }: PeopleFieldProps) {
  const { t } = useTranslation();
  const errorOf = useErrorOf(useFormContext<RequestValues>());
  return (
    <FormField label={t("reports.form.people")} error={errorOf("personIds")}>
      {({ id, describedBy, isInvalid }) => (
        <PersonPicker
          id={id}
          label={t("reports.form.addPerson")}
          choices={people}
          chosen={value}
          limit={REPORT_PEOPLE_LIMIT}
          onAdd={onAdd}
          describedBy={describedBy}
          invalid={isInvalid}
          className="h-11 tablet:h-10"
        />
      )}
    </FormField>
  );
}
