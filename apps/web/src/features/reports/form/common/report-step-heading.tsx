import { useTranslation } from "react-i18next";
import { StepHeading } from "@/shared/ui/form-steps/step-heading";
import type { OwnStep, RequestStep } from "./report-steps";

type ReportStepHeadingProps =
  { form: "own"; step: OwnStep } | { form: "request"; step: RequestStep };

/** A step's title, with one line of help that differs between the two forms. */
export function ReportStepHeading({ form, step }: ReportStepHeadingProps) {
  const { t } = useTranslation();
  return (
    <StepHeading
      title={t(`reports.form.steps.${step}.title`)}
      description={t(`reports.form.steps.${step}.${form}`)}
    />
  );
}
