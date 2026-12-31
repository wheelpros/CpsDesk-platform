import type { FormQuestion } from "@cpsdesk/contracts";
import { List } from "lucide-react";
import { useState, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/button";
import { PAPER } from "@/features/forms/builder/paper";
import { minutesFor } from "@/features/forms/common/question-types";
import { SheetDialog } from "@/shared/ui/sheet-dialog";
import { AnswerControl } from "../controls/answer-control";
import { AnswerNote } from "../controls/answer-note";
import { JourneyPath } from "../journey/journey-path";
import { SectionMap } from "../journey/section-map";
import { answerId, SECTION_HEADING_ID, type AnswerFlow } from "../use-answer-flow";
import type { SaveState } from "@/shared/hooks/use-save-as-typed";

interface SectionScreenProps {
  flow: AnswerFlow;
  saved: SaveState;
}

/** A long form, one section a page, beside the map of all of them. Going on is never blocked. */
export function SectionScreen({ flow, saved }: SectionScreenProps) {
  const { t } = useTranslation();
  const [isPeeking, setIsPeeking] = useState(false);
  return (
    <div className="grid content-start gap-4.5 pb-0 tablet:grid-cols-[minmax(0,1.5fr)_minmax(0,0.8fr)] tablet:gap-8 xl:gap-11">
      <div className="grid min-w-0 content-start gap-4.5">
        <JourneyPath flow={flow} saved={saved} />
        <Button
          variant="secondary"
          className="h-11.5 justify-between tablet:hidden"
          onClick={() => setIsPeeking(true)}
        >
          {t("forms.answer.allSections")}
          <List aria-hidden />
        </Button>
        <SectionForm flow={flow} />
      </div>
      <aside
        aria-label={t("forms.answer.sections")}
        className={cn(PAPER, "sticky top-4 hidden self-start tablet:block tablet:p-4")}
      >
        <SectionMap flow={flow} />
      </aside>
      {isPeeking && (
        <SheetDialog title={t("forms.answer.sections")} onClose={() => setIsPeeking(false)}>
          <SectionMap flow={flow} onPick={() => setIsPeeking(false)} />
        </SheetDialog>
      )}
    </div>
  );
}

/** Enter goes on to the next field instead of leaving the section half answered. */
function goToNextField(event: KeyboardEvent<HTMLFormElement>) {
  const field = event.target;
  if (event.key !== "Enter" || !(field instanceof HTMLInputElement)) return;
  event.preventDefault();
  const fields = [
    ...event.currentTarget.querySelectorAll<HTMLElement>(
      "input:not([type=file]), textarea, button[id^=answer-], button[type=submit]",
    ),
  ];
  fields[fields.indexOf(field) + 1]?.focus();
}

function SectionForm({ flow }: { flow: AnswerFlow }) {
  const { t } = useTranslation();
  const section = flow.form.sections[flow.step]!;
  const minutes = minutesFor(section.questions);
  const isLast = flow.step === flow.count - 1;
  return (
    <form
      noValidate
      className="grid min-w-0 gap-4"
      onKeyDown={goToNextField}
      onSubmit={(event) => {
        event.preventDefault();
        flow.next();
      }}
    >
      <header className="grid gap-1">
        <h2
          id={SECTION_HEADING_ID}
          tabIndex={-1}
          className="text-2xl leading-tight font-bold text-balance outline-none [overflow-wrap:anywhere] tablet:text-[32px]"
        >
          <bdi>{section.title}</bdi>
        </h2>
        <p className="text-sm text-ink/80">{t("forms.answer.about", { count: minutes })}</p>
      </header>
      {section.questions.map((question) => (
        <SectionQuestion key={question.id} flow={flow} question={question} />
      ))}
      <div className="sticky bottom-0 z-10 -mx-4 grid gap-2.5 bg-brand-soft px-4 pt-3 pb-3.5 tablet:static tablet:mx-0 tablet:flex tablet:p-0">
        <Button type="submit" className="h-13.5 rounded-2xl px-8 text-base tablet:order-2">
          {t(isLast ? "forms.answer.review" : "forms.answer.nextSection")}
        </Button>
        {flow.step > 0 && (
          <Button
            type="button"
            variant="secondary"
            className="h-13.5 rounded-2xl tablet:order-1"
            onClick={flow.back}
          >
            {t("forms.answer.back")}
          </Button>
        )}
      </div>
    </form>
  );
}

function SectionQuestion({ flow, question }: { flow: AnswerFlow; question: FormQuestion }) {
  const { t } = useTranslation();
  const [problem, setProblem] = useState<string | null>(null);
  const titleId = `${answerId(question.id)}-title`;
  const stopped = flow.problemWith(question.id);
  const note = problem ?? (stopped && t(stopped));
  return (
    <div className="grid min-w-0 gap-3 rounded-[1.375rem] bg-surface p-4.5 tablet:p-6">
      <div className="grid gap-1">
        <h3
          id={titleId}
          className="text-[17px] leading-snug font-bold [overflow-wrap:anywhere] tablet:text-lg"
        >
          <bdi>{question.prompt}</bdi>
        </h3>
        <QuestionHint question={question} />
      </div>
      <div>
        <AnswerControl
          question={question}
          value={flow.answers[question.id]}
          labelledBy={titleId}
          invalid={Boolean(note)}
          size="small"
          onChange={(value) => {
            setProblem(null);
            flow.answer(question.id, value);
          }}
          onProblem={setProblem}
        />
        <AnswerNote questionId={question.id} text={note} />
      </div>
    </div>
  );
}

function QuestionHint({ question }: { question: FormQuestion }) {
  const { t } = useTranslation();
  const hints = [
    !question.required && t("forms.question.optional"),
    question.type === "checklist" &&
      t(question.single ? "forms.answer.chooseOne" : "forms.answer.chooseSeveral"),
  ].filter(Boolean);
  if (!hints.length) return null;
  return <p className="text-[13px] text-ink/80">{hints.join(" · ")}</p>;
}
