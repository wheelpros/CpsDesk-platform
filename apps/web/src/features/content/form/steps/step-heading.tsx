import { useTranslation } from "react-i18next";
import type { StepAudience } from "@/shared/ui/form-steps/audience-tag";
import { StepHeading as Heading } from "@/shared/ui/form-steps/step-heading";
import type { PostStep } from "../model/post-steps";

const AUDIENCE: Record<PostStep, StepAudience> = {
  post: "client",
  team: "team",
  publish: "release",
};

/** The step's title, with who sees what it holds: the client, the team only, or when it goes out. */
export function StepHeading({ step }: { step: PostStep }) {
  const { t } = useTranslation();
  return (
    <Heading
      title={t(`content.steps.${step}.title`)}
      audience={{ kind: AUDIENCE[step], label: t(`content.steps.${step}.audience`) }}
      description={t(`content.steps.${step}.hint`)}
    />
  );
}
