import { useTranslation } from "react-i18next";
import { StepBar } from "@/shared/ui/form-steps/step-bar";
import { useBuilderContext } from "../builder-context";
import type { BuilderStep } from "../checks/checks";

export const BUILDER_STEPS = ["details", "questions", "preview"] as const;
type StepName = (typeof BUILDER_STEPS)[number];

const numberOf = (name: StepName) => (BUILDER_STEPS.indexOf(name) + 1) as BuilderStep;
export const nameOf = (step: BuilderStep): StepName => BUILDER_STEPS[step - 1]!;

/** The three steps, as every stepped form shows them; a step left with something to fix is marked. */
export function BuilderSteps() {
  const { t } = useTranslation();
  const { step, goToStep, failedSteps } = useBuilderContext();
  return (
    <StepBar
      label={t("forms.builder.steps.label")}
      steps={BUILDER_STEPS.map((id) => ({
        id,
        title: t(`forms.builder.step.${id}`),
        caption: t(`forms.builder.steps.${id}.audience`),
      }))}
      current={nameOf(step)}
      failed={failedSteps.map(nameOf)}
      needsFixLabel={t("forms.builder.steps.needsFix")}
      onStep={(name) => goToStep(numberOf(name))}
    />
  );
}
