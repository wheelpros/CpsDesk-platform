import { useTranslation } from "react-i18next";
import { StepHeading, type StepAudience } from "@/shared/ui/form-steps/step-heading";
import type { PhaseStep } from "../model/phase-steps";

const AUDIENCE: Record<PhaseStep, StepAudience> = {
  details: "client",
  team: "team",
  publish: "release",
};

/** The step's title, with who sees what it holds: the client, the team only, or when it goes out. */
export function PhaseStepHeading({ step }: { step: PhaseStep }) {
  const { t } = useTranslation();
  return (
    <StepHeading
      title={t(`projects.phaseForm.steps.${step}.title`)}
      audience={AUDIENCE[step]}
      audienceLabel={t(`projects.phaseForm.steps.${step}.audience`)}
      description={t(`projects.phaseForm.steps.${step}.hint`)}
    />
  );
}
