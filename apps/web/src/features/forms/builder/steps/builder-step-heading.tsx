import { useTranslation } from "react-i18next";
import type { StepAudience } from "@/shared/ui/form-steps/audience-tag";
import { StepHeading } from "@/shared/ui/form-steps/step-heading";
import type { BUILDER_STEPS } from "./builder-steps";

type StepName = (typeof BUILDER_STEPS)[number];

const AUDIENCE: Record<StepName, StepAudience> = {
  details: "client",
  questions: "client",
  preview: "release",
};

/** The step's title, with who sees what it holds, as on every stepped form. */
export function BuilderStepHeading({ step }: { step: StepName }) {
  const { t } = useTranslation();
  return (
    <StepHeading
      title={t(`forms.builder.step.${step}`)}
      audience={{ kind: AUDIENCE[step], label: t(`forms.builder.steps.${step}.audience`) }}
      description={t(`forms.builder.steps.${step}.hint`)}
    />
  );
}
