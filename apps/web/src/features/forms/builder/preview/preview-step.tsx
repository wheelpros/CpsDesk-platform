import { Clock, Layers, MessageSquareText, Pencil, Send, Star } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { cn } from "@/shared/lib/cn";
import { FactTiles } from "../../common/fact-tiles";
import { QuestionKind } from "../../common/question-kind";
import { minutesFor } from "../../common/question-types";
import { useBuilderContext } from "../builder-context";
import { questionsOf, type DraftSection } from "../draft/draft";
import { PAPER } from "../paper";
import { QuestionNumber } from "../questions/question-number";
import { QuestionTitle } from "../questions/question-line";
import { BuilderStepHeading } from "../steps/builder-step-heading";

interface PreviewStepProps {
  clientName: string;
  reviews: boolean;
}

/** The whole form as it will be sent. Any question can be opened from here. */
export function PreviewStep({ clientName, reviews }: PreviewStepProps) {
  const { t } = useTranslation();
  const { draft, sectioned } = useBuilderContext();
  const questions = questionsOf(draft);
  const required = questions.filter((question) => question.required).length;
  const minutes = minutesFor(questions);
  return (
    <div className="grid gap-4.5">
      <BuilderStepHeading step="preview" />
      <article className={cn(PAPER, "grid gap-4 tablet:p-8")}>
        <header className="grid gap-1">
          <p className="text-sm text-ink-muted">
            {t("forms.reader.for")} <bdi>{clientName}</bdi>
          </p>
          <h2 className="text-[22px] font-bold [overflow-wrap:anywhere] tablet:text-2xl">
            <bdi>{draft.title}</bdi>
          </h2>
          {draft.description.trim() && (
            <p className="text-sm whitespace-pre-line">
              <bdi>{draft.description}</bdi>
            </p>
          )}
        </header>
        <FactTiles
          facts={[
            {
              icon: MessageSquareText,
              value: questions.length,
              label: t("forms.fact.questions", { count: questions.length }),
            },
            { icon: Star, value: required, label: t("forms.fact.required") },
            {
              icon: Clock,
              value: `~${minutes}`,
              label: t("forms.fact.minutes", { count: minutes }),
            },
            ...(sectioned
              ? [
                  {
                    icon: Layers,
                    value: draft.sections.length,
                    label: t("forms.fact.sections", { count: draft.sections.length }),
                  },
                ]
              : []),
          ]}
        />
        {draft.sections.map((section) => (
          <PreviewSection key={section.key} section={section} />
        ))}
        <p className="flex items-center gap-2.5 rounded-control bg-success-soft p-3.5 text-sm text-success">
          <Send className="size-4 shrink-0 rtl:-scale-x-100" aria-hidden />
          {t(reviews ? "forms.builder.nextDirect" : "forms.builder.nextReview")}
        </p>
      </article>
    </div>
  );
}

function PreviewSection({ section }: { section: DraftSection }) {
  const { t } = useTranslation();
  const { draft, sectioned, goToStep, openSection, openQuestion } = useBuilderContext();
  const before = questionsOf(draft).findIndex(({ key }) => key === section.questions[0]?.key);
  const title = sectioned ? section.title : t("forms.builder.step.questions");
  const edit = () => {
    goToStep(2);
    openSection(section.key);
  };
  const editQuestion = (key: string) => {
    goToStep(2);
    openQuestion(key);
  };
  return (
    <section className="grid gap-1">
      <header className="flex items-center justify-between gap-2">
        <h3 className="min-w-0 truncate text-base font-bold" title={title}>
          <bdi>{title}</bdi>
        </h3>
        <Button variant="ghost" className="h-11 shrink-0 tablet:h-9" onClick={edit}>
          <Pencil aria-hidden />
          {t("forms.action.edit")}
        </Button>
      </header>
      <ol>
        {section.questions.map((question, i) => (
          <li key={question.key} className="border-t border-line">
            <button
              type="button"
              onClick={() => editQuestion(question.key)}
              className="grid w-full min-w-0 grid-cols-[1.75rem_minmax(0,1fr)] gap-3 rounded-lg px-1 py-3 text-start hover:bg-nav-hover"
            >
              <QuestionNumber questionKey={question.key} number={before + i + 1} />
              <span className="grid min-w-0 gap-1">
                <span className="sr-only">
                  {t("forms.builder.editQuestion", { number: before + i + 1 })}
                </span>
                <QuestionTitle question={question} />
                <QuestionKind question={question} />
              </span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
