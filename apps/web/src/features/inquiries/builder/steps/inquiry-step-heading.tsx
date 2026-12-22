import { useTranslation } from "react-i18next";
import type { StepAudience } from "@/shared/ui/form-steps/audience-tag";
import { StepHeading } from "@/shared/ui/form-steps/step-heading";
import type { InquiryStep } from "../model/inquiry-steps";

const AUDIENCE: Record<InquiryStep, StepAudience> = {
  details: "client",
  questions: "client",
  settings: "team",
  preview: "release",
};

/** The step's title, with who sees what it holds: visitors, the team only, or the form as it goes out. */
export function InquiryStepHeading({ step }: { step: InquiryStep }) {
  const { t } = useTranslation();
  return (
    <StepHeading
      title={t(`inquiries.builder.steps.${step}.title`)}
      audience={{ kind: AUDIENCE[step], label: t(`inquiries.builder.steps.${step}.audience`) }}
      description={t(`inquiries.builder.steps.${step}.hint`)}
    />
  );
}
