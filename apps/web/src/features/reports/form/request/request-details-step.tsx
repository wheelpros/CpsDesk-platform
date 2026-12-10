import { REPORT_PEOPLE_LIMIT, type ReportOptions } from "@cpsdesk/contracts";
import { Controller, useFormContext } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useErrorOf } from "@/shared/hooks/use-error-of";
import { cn } from "@/shared/lib/cn";
import { DatePicker } from "@/shared/ui/date-picker";
import { FormField } from "@/shared/ui/form-field";
import { FormCard } from "@/shared/ui/form-steps/form-card";
import { chosenFrom } from "../../people/choices";
import { PersonPicker } from "../../people/person-picker";
import { PersonRows } from "../../people/person-rows";
import { ReportStepHeading } from "../common/report-step-heading";
import { TitleField } from "../common/title-field";
import type { RequestValues } from "./request-values";

interface RequestDetailsStepProps {
  options: ReportOptions;
  /** A new request chooses its people; a plan being edited already has its one. */
  withPeople: boolean;
}

/** What is asked for, from whom and by when. */
export function RequestDetailsStep({ options, withPeople }: RequestDetailsStepProps) {
  const form = useFormContext<RequestValues>();
  const personIds = form.watch("personIds");
  const setPeople = (ids: string[]) => {
    form.setValue("personIds", ids, { shouldDirty: true });
    form.clearErrors("personIds");
  };
  return (
    <div className="grid gap-5">
      <ReportStepHeading form="request" step="details" />
      <FormCard>
        <TitleField />
      </FormCard>
      <FormCard>
        <div className={cn("grid gap-4.5", withPeople && "tablet:grid-cols-2")}>
          {withPeople && (
            <PeopleField
              people={options.people}
              value={personIds}
              onAdd={(id) => setPeople([...personIds, id])}
            />
          )}
          <DueDateField today={options.today} />
        </div>
        {personIds.length > 0 && (
          <PersonRows
            people={chosenFrom(options.people, personIds)}
            onRemove={(removed) => setPeople(personIds.filter((id) => id !== removed))}
          />
        )}
      </FormCard>
    </div>
  );
}

interface PeopleFieldProps {
  people: ReportOptions["people"];
  value: readonly string[];
  onAdd: (id: string) => void;
}

function PeopleField({ people, value, onAdd }: PeopleFieldProps) {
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

function DueDateField({ today }: { today: string }) {
  const { t } = useTranslation();
  const form = useFormContext<RequestValues>();
  const errorOf = useErrorOf(form);
  return (
    <FormField label={t("reports.form.dueDate")} error={errorOf("dueDate")}>
      {({ id, describedBy, isInvalid }) => (
        <Controller
          control={form.control}
          name="dueDate"
          render={({ field }) => (
            <DatePicker
              id={id}
              value={field.value}
              onChange={(day) => {
                field.onChange(day);
                form.clearErrors("dueDate");
              }}
              placeholder={t("reports.form.notSet")}
              min={today}
              invalid={isInvalid}
              describedBy={describedBy}
            />
          )}
        />
      )}
    </FormField>
  );
}
