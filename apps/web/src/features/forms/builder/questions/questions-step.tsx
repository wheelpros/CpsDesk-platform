import { FORM_SECTION_LIMIT } from "@cpsdesk/contracts";
import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { useBuilderContext } from "../builder-context";
import { questionsOf } from "../draft/draft";
import { BuilderStepHeading } from "../steps/builder-step-heading";
import { SectionCard } from "./section-card";

/** From this many questions on, splitting into sections is suggested. */
const LONG_FORM = 10;

/** Step two: the questions, in one list or in sections. */
export function QuestionsStep() {
  const { t } = useTranslation();
  const { draft, sectioned, splitOff, audience } = useBuilderContext();
  const isLong = !sectioned && questionsOf(draft).length > LONG_FORM;
  return (
    <div className="grid gap-3">
      {audience === "client" ? (
        <BuilderStepHeading step="questions" />
      ) : (
        <h2 className="text-lg font-bold">{t("forms.builder.step.questions")}</h2>
      )}
      {isLong && (
        <p className="rounded-control bg-brand-soft p-3 text-[13px]">
          {t("forms.builder.longForm")}
        </p>
      )}
      {draft.sections.map((section, i) => (
        <SectionCard key={section.key} section={section} index={i} />
      ))}
      {draft.sections.length < FORM_SECTION_LIMIT && (
        <Button
          variant="secondary"
          className="h-11.5 rounded-2xl tablet:h-10 tablet:justify-self-start"
          onClick={splitOff}
        >
          <Plus aria-hidden />
          {t(sectioned ? "forms.builder.addSection" : "forms.builder.split")}
        </Button>
      )}
    </div>
  );
}
