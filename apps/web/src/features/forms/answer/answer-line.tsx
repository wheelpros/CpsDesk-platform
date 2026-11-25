import type { FormQuestion } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { AnswerText } from "./answer-text";
import { isFilled } from "./answers";
import type { AnswerFlow } from "./use-answer-flow";

interface AnswerLineProps {
  flow: AnswerFlow;
  question: FormQuestion;
  onPick?: () => void;
}

/** A question and its answer on the sheet. Choosing it goes back to the question. */
export function AnswerLine({ flow, question, onPick }: AnswerLineProps) {
  const { t } = useTranslation();
  const answer = flow.answers[question.id];
  const isHere =
    flow.stage === "ask" && !flow.sectioned && flow.questions[flow.step]?.id === question.id;
  return (
    <button
      type="button"
      title={t("forms.answer.change")}
      aria-current={isHere ? "step" : undefined}
      onClick={() => {
        onPick?.();
        flow.goToQuestion(question.id);
      }}
      className="grid min-h-14 w-full min-w-0 gap-0.5 rounded-control px-3 py-2.5 text-start [overflow-wrap:anywhere] hover:bg-nav-hover aria-[current=step]:bg-brand-soft"
    >
      <span className="text-[13px] text-ink/80">
        <bdi>{question.prompt}</bdi>
      </span>
      <span className={cn("line-clamp-3 whitespace-pre-line", isFilled(answer) && "font-bold")}>
        <AnswerText answer={answer} />
      </span>
    </button>
  );
}
