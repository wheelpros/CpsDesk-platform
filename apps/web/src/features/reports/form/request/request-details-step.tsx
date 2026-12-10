import { type ReportOptions } from "@cpsdesk/contracts";
import { useFormContext } from "react-hook-form";
import { cn } from "@/shared/lib/cn";
import { FormCard } from "@/shared/ui/form-steps/form-card";
import { chosenFrom } from "../../people/choices";
import { PersonRows } from "../../people/person-rows";
import { ReportStepHeading } from "../common/report-step-heading";
import { TitleField } from "../common/title-field";
import { DueDateField } from "./due-date-field";
import { PeopleField } from "./people-field";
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
