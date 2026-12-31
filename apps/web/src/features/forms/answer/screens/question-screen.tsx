import { useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/button";
import { PAPER } from "@/features/forms/builder/paper";
import { SheetDialog } from "@/shared/ui/sheet-dialog";
import { AnswerControl } from "../controls/answer-control";
import { AnswerNote } from "../controls/answer-note";
import { isFilled } from "../answers";
import { JourneyPath } from "../journey/journey-path";
import { LivePaper } from "../live-paper";
import { useLetterKeys } from "../use-letter-keys";
import { answerId, type AnswerFlow } from "../use-answer-flow";
import type { SaveState } from "@/shared/hooks/use-save-as-typed";

interface QuestionScreenProps {
  flow: AnswerFlow;
  saved: SaveState;
}

/** One large question beside the sheet it is filling in. */
export function QuestionScreen({ flow, saved }: QuestionScreenProps) {
  const { t } = useTranslation();
  const [isPeeking, setIsPeeking] = useState(false);
  return (
    <div className="grid content-start gap-4.5 tablet:grid-cols-[minmax(0,1.25fr)_minmax(0,0.9fr)] tablet:content-center tablet:items-center tablet:gap-8 xl:gap-11">
      <div className="grid min-w-0 content-start gap-4.5 tablet:gap-7">
        <JourneyPath flow={flow} saved={saved} />
        <Button
          variant="secondary"
          className="h-11.5 tablet:hidden"
          onClick={() => setIsPeeking(true)}
        >
          {t("forms.answer.seeAnswers")}
        </Button>
        <Question key={flow.questions[flow.step]!.id} flow={flow} />
      </div>
      <aside
        aria-label={t("forms.answer.soFar")}
        className={cn(
          PAPER,
          "hidden max-h-[70dvh] overflow-y-auto tablet:block tablet:rotate-1 tablet:p-5 tablet:rtl:-rotate-1",
        )}
        tabIndex={0}
      >
        <LivePaper flow={flow} />
      </aside>
      {isPeeking && (
        <SheetDialog title={t("forms.answer.soFar")} onClose={() => setIsPeeking(false)}>
          <LivePaper flow={flow} onPick={() => setIsPeeking(false)} />
        </SheetDialog>
      )}
    </div>
  );
}

function Question({ flow }: { flow: AnswerFlow }) {
  const { t } = useTranslation();
  const question = flow.questions[flow.step]!;
  const answer = flow.answers[question.id];
  const [problem, setProblem] = useState<string | null>(null);
  const isLast = flow.step === flow.count - 1;
  const canSkip = !question.required && !isFilled(answer);
  const titleId = `${answerId(question.id)}-title`;
  const stopped = flow.problemWith(question.id);
  const note = problem ?? (stopped && t(stopped));
  useLetterKeys(question, answer, (value) => flow.answer(question.id, value));
  return (
    <form
      noValidate
      className="grid min-w-0 gap-5 tablet:gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        flow.next();
      }}
    >
      <div className="grid min-w-0 gap-4">
        <h2
          id={titleId}
          className="text-2xl leading-tight font-bold text-balance [overflow-wrap:anywhere] tablet:text-[34px]"
        >
          <bdi>{question.prompt}</bdi>
        </h2>
        {!question.required && (
          <p className="text-sm text-ink/80">{t("forms.question.optional")}</p>
        )}
        <div>
          <AnswerControl
            question={question}
            value={answer}
            labelledBy={titleId}
            invalid={Boolean(note)}
            size="large"
            onChange={(value) => {
              setProblem(null);
              flow.answer(question.id, value);
            }}
            onProblem={setProblem}
          />
          <AnswerNote questionId={question.id} text={note} />
        </div>
      </div>
      <div className="sticky bottom-0 z-10 -mx-4 mt-auto grid gap-2.5 bg-brand-soft px-4 pt-3 pb-3.5 tablet:static tablet:mx-0 tablet:flex tablet:flex-wrap tablet:items-center tablet:p-0">
        <Button type="submit" className="h-13.5 rounded-2xl px-8 text-base tablet:order-2">
          {t(canSkip ? "forms.answer.skip" : isLast ? "forms.answer.review" : "forms.answer.next")}
        </Button>
        {flow.step > 0 && (
          <Button
            variant="secondary"
            className="h-13.5 rounded-2xl tablet:order-1"
            onClick={flow.back}
            type="button"
          >
            {t("forms.answer.back")}
          </Button>
        )}
        <span className="order-3 hidden text-[13px] text-ink/80 tablet:inline">
          {t(
            `forms.keys.${question.type === "checklist" ? (question.single ? "one" : "several") : question.type}`,
          )}
        </span>
      </div>
    </form>
  );
}
