import { useTranslation } from "react-i18next";
import type { StepAudience } from "@/shared/ui/form-steps/audience-tag";
import { StepHeading } from "@/shared/ui/form-steps/step-heading";

interface WorkStepHeadingProps {
  audience: StepAudience;
  /** Where the step's words are: its title, audience and hint. */
  copy: string;
}

/** A step's title, with who sees what it holds: the client, the team only, or when it goes out. */
export function WorkStepHeading({ audience, copy }: WorkStepHeadingProps) {
  const { t } = useTranslation();
  return (
    <StepHeading
      title={t(`${copy}.title`)}
      audience={{ kind: audience, label: t(`${copy}.audience`) }}
      description={t(`${copy}.hint`)}
    />
  );
}
