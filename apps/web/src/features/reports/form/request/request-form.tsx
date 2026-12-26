import type { ActivityReport, ReportOptions } from "@cpsdesk/contracts";
import { zodResolver } from "@hookform/resolvers/zod";
import { Send } from "lucide-react";
import { FormProvider, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { SteppedForm } from "@/shared/ui/form-steps/stepped-form";
import { useStepNavigation } from "@/shared/ui/form-steps/use-step-navigation";
import { ActivityList } from "../../activities/editor/activity-list";
import { LoadTemplate } from "../../activities/editor/load-template";
import { chosenFrom } from "../../people/choices";
import { usePersonName } from "../../people/use-person-name";
import { CancelLink } from "../common/cancel-link";
import { ReportStepHeading } from "../common/report-step-heading";
import { REQUEST_STEPS, type RequestStep } from "../common/report-steps";
import { RequestDetailsStep } from "./request-details-step";
import { RequestPreviewStep } from "./request-preview-step";
import {
  REQUEST_STEP_FIELDS,
  requestForm,
  requestValuesOf,
  type RequestValues,
} from "./request-values";
import { useSaveRequest } from "./use-save-request";

interface RequestFormProps {
  options: ReportOptions;
  /** The requested report whose plan is being edited. */
  report?: ActivityReport;
  step: RequestStep;
  onStep: (step: RequestStep) => void;
}

/** Asks people for a report, or edits the plan of one already asked for, in three steps. */
export function RequestForm({ options, report, step, onStep }: RequestFormProps) {
  const { t } = useTranslation();
  const nameOf = usePersonName();
  const rules = { today: options.today, report };
  const form = useForm<RequestValues>({
    resolver: zodResolver(requestForm(rules)),
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: requestValuesOf(rules),
  });
  const { save, isPending, hasSaved, problem } = useSaveRequest(report);
  const { failed, goTo, openFirstFailed } = useStepNavigation({
    form,
    steps: REQUEST_STEPS,
    fieldsOf: REQUEST_STEP_FIELDS,
    step,
    onStep,
  });
  const { isDirty } = form.formState;
  const people = report
    ? [nameOf(report.author)]
    : chosenFrom(options.people, form.watch("personIds")).map(({ name }) => name);

  return (
    <FormProvider {...form}>
      <SteppedForm
        label={t("reports.form.steps.label")}
        steps={REQUEST_STEPS.map((id) => ({ id, title: t(`reports.form.steps.${id}.title`) }))}
        step={step}
        failed={failed}
        onStep={goTo}
        onSubmit={() => void form.handleSubmit((values) => save(values), openFirstFailed)()}
        cancel={<CancelLink reportId={report?.id} tab="team" />}
        finish={
          <Button key="submit" type="submit" disabled={isPending} aria-busy={isPending}>
            <Send aria-hidden className="rtl:-scale-x-100" />
            {t(report ? "reports.form.saveChanges" : "reports.form.sendRequest")}
          </Button>
        }
        problem={problem}
        unsaved={() => isDirty && !hasSaved()}
      >
        <div hidden={step !== "details"}>
          <RequestDetailsStep options={options} withPeople={!report} />
        </div>
        <div hidden={step !== "activities"}>
          <ActivityList
            withWork={false}
            heading={<ReportStepHeading form="request" step="activities" />}
            tools={(add) => <LoadTemplate onLoad={add} />}
          />
        </div>
        {step === "preview" && <RequestPreviewStep people={people} />}
      </SteppedForm>
    </FormProvider>
  );
}
