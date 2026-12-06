import { useTranslation } from "react-i18next";
import { QuestionKind } from "../../common/question-kind";
import { useBuilderContext } from "../builder-context";
import { CheckNote } from "../checks/check-note";
import { fieldKey } from "../checks/checks";
import type { DraftQuestion } from "../draft/draft";
import { QuestionNumber } from "./question-number";

interface QuestionLineProps {
  question: DraftQuestion;
  number: number;
}

/** A closed question. Choosing it opens it. */
export function QuestionLine({ question, number }: QuestionLineProps) {
  const { t } = useTranslation();
  const { openQuestion, errorOf } = useBuilderContext();
  const error = errorOf(fieldKey.prompt(question.key)) ?? errorOf(fieldKey.options(question.key));
  return (
    <button
      type="button"
      onClick={() => openQuestion(question.key)}
      className="grid min-w-0 grid-cols-[1.75rem_minmax(0,1fr)] gap-2.5 rounded-2xl px-3 py-3.5 text-start hover:bg-nav-hover tablet:gap-3"
    >
      <QuestionNumber questionKey={question.key} number={number} />
      <span className="grid min-w-0 gap-1">
        <span className="sr-only">{t("forms.builder.editQuestion", { number })}</span>
        <QuestionTitle question={question} />
        <QuestionKind question={question} />
        <CheckNote check={error} />
      </span>
    </button>
  );
}

/** One line, the whole text on hover, and a star when it must be answered. */
export function QuestionTitle({ question }: { question: DraftQuestion }) {
  const { t } = useTranslation();
  return (
    <span className="flex min-w-0 items-baseline gap-1">
      <span className="truncate text-[15px] font-bold" title={question.prompt || undefined}>
        <bdi>{question.prompt || t("forms.builder.untitledQuestion")}</bdi>
      </span>
      {question.required && (
        <span className="text-danger">
          <span aria-hidden>*</span>
          <span className="sr-only">{t("forms.question.required")}</span>
        </span>
      )}
    </span>
  );
}
