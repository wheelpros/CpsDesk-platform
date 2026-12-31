import type { Locale } from "@cpsdesk/contracts";
import { STEP_SECTIONS, type ContractStep } from "../steps/contract-steps";
import { SectionFields, SectionGroups } from "../parts/section-fields";
import { DatesQuestion } from "./dates-question";
import { MoreQuestion } from "./more-question";
import { NameQuestion } from "./name-question";
import { RevisionsQuestion } from "./revisions-question";

interface StepAnswersProps {
  step: Exclude<ContractStep, "client" | "send">;
  language: Locale;
}

/** The inputs of every question that is only about the contract's own words. */
export function StepAnswers({ step, language }: StepAnswersProps) {
  switch (step) {
    case "name":
      return <NameQuestion />;
    case "work":
      return <SectionGroups sections={STEP_SECTIONS.work} />;
    case "money":
      return <SectionFields section="payment" />;
    case "dates":
      return <DatesQuestion />;
    case "revisions":
      return <RevisionsQuestion language={language} />;
    case "more":
      return <MoreQuestion />;
  }
}
