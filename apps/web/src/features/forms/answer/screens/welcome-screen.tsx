import { Check, Clock, MessageSquareText, Users } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAgencyName } from "@/shared/agency/agency-context";
import { isolate } from "@/shared/lib/bidi";
import { cn } from "@/shared/lib/cn";
import { formatList } from "@/shared/lib/lists";
import { Button } from "@/shared/ui/button";
import { PAPER } from "@/features/forms/builder/paper";
import { FactTiles } from "@/features/forms/common/fact-tiles";
import { QUESTION_ICON, minutesFor } from "@/features/forms/common/question-types";
import { isFilled } from "../answers";
import { answeredCount } from "../journey/progress";
import { SectionLine } from "../journey/section-map";
import type { AnswerFlow } from "../use-answer-flow";

/** Long enough to show what is asked without becoming the form itself. */
const LISTED_QUESTIONS = 8;

export function WelcomeScreen({ flow }: { flow: AnswerFlow }) {
  const { t, i18n } = useTranslation();
  const agency = useAgencyName();
  const { form, questions, answers } = flow;
  const done = answeredCount(form, answers);
  const minutes = minutesFor(questions.filter(({ id }) => !isFilled(answers[id])));
  return (
    <div className="grid content-start gap-6 pt-2 pb-6 tablet:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] tablet:content-center tablet:items-center tablet:gap-11">
      <div className="grid min-w-0 gap-4">
        <div className="grid gap-2">
          <p className="text-ink/80">{t("forms.answer.from", { agency: isolate(agency) })}</p>
          <h2 className="text-[27px] leading-tight font-bold text-balance [overflow-wrap:anywhere] tablet:text-[42px]">
            <bdi>{form.title}</bdi>
          </h2>
          {form.description && (
            <p className="text-base whitespace-pre-line tablet:text-[17px]">
              <bdi>{form.description}</bdi>
            </p>
          )}
        </div>
        <FactTiles
          facts={[
            done
              ? {
                  icon: Check,
                  value: `${done} / ${questions.length}`,
                  label: t("forms.fact.answered"),
                }
              : {
                  icon: MessageSquareText,
                  value: questions.length,
                  label: t("forms.fact.questions", { count: questions.length }),
                },
            {
              icon: Clock,
              value: `~${minutes}`,
              label: t("forms.fact.minutesLeft", { count: minutes }),
            },
            { icon: Users, value: 1, label: t("forms.fact.perCompany") },
          ]}
        />
        {form.startedBy.length > 0 && (
          <p className="text-sm text-ink/80">
            {t("forms.answer.startedBy", {
              names: formatList(form.startedBy.map(isolate), i18n.language),
              count: form.startedBy.length,
            })}
          </p>
        )}
        <Button
          className="h-13.5 rounded-2xl px-8 text-base tablet:justify-self-start"
          onClick={flow.begin}
        >
          {t(done ? "forms.answer.continue" : "forms.answer.start")}
        </Button>
      </div>
      <Contents flow={flow} />
    </div>
  );
}

function Contents({ flow }: { flow: AnswerFlow }) {
  const { t } = useTranslation();
  const { form, questions, answers, sectioned } = flow;
  const more = questions.length - LISTED_QUESTIONS;
  return (
    <ul
      aria-label={t("forms.answer.contents")}
      className={cn(
        PAPER,
        "grid gap-2 text-[15px] tablet:rotate-2 tablet:gap-4 tablet:p-7 tablet:text-base tablet:rtl:-rotate-2",
      )}
    >
      {sectioned
        ? form.sections.map((section, i) => (
            <li key={i}>
              <SectionLine section={section} index={i} answers={answers} />
            </li>
          ))
        : questions.slice(0, LISTED_QUESTIONS).map((question) => {
            const Icon = QUESTION_ICON[question.type];
            return (
              <li key={question.id} className="flex min-w-0 items-center gap-2.5">
                <Icon className="size-4 shrink-0 text-(--tint)" aria-hidden />
                <span className="truncate" title={question.prompt}>
                  <bdi>{question.prompt}</bdi>
                </span>
              </li>
            );
          })}
      {!sectioned && more > 0 && (
        <li className="text-[13px] text-ink/80">{t("forms.more", { count: more })}</li>
      )}
    </ul>
  );
}
