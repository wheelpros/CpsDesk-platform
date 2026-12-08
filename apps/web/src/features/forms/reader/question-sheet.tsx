import type { FormAnswer, FormQuestion, FormSection } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { QuestionKind } from "../common/question-kind";
import { AnswerValue, OptionList } from "./answer-value";

interface QuestionSheetProps {
  sections: readonly FormSection[];
  /** Left out until the form is answered, or when the viewer may not read them. */
  answers?: readonly FormAnswer[];
}

/** Every question in full, numbered through the sections, with its answer when there is one. */
export function QuestionSheet({ sections, answers }: QuestionSheetProps) {
  const starts = sections.map((_, i) =>
    sections.slice(0, i).reduce((total, section) => total + section.questions.length, 1),
  );
  return (
    <div className="grid gap-6">
      {sections.map((section, i) => (
        <section key={i} className="grid gap-3.5">
          {section.title && (
            <h3 className="text-base font-bold">
              <bdi>{section.title}</bdi>
            </h3>
          )}
          <ol className="grid gap-4.5">
            {section.questions.map((question, k) => (
              <li key={question.id} className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-2.5">
                <span className="grid size-7 place-items-center rounded-full bg-brand-soft text-[13px] font-bold tabular-nums">
                  {starts[i]! + k}
                </span>
                <QuestionBody
                  question={question}
                  answer={answers?.find((answer) => answer.questionId === question.id)}
                  answered={Boolean(answers)}
                />
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

interface QuestionBodyProps {
  question: FormQuestion;
  answer?: FormAnswer;
  answered: boolean;
}

function QuestionBody({ question, answer, answered }: QuestionBodyProps) {
  const { t } = useTranslation();
  return (
    <div className="grid min-w-0 gap-1.5 pt-0.5">
      <p className="font-bold [overflow-wrap:anywhere]">
        <bdi>{question.prompt}</bdi>
      </p>
      <QuestionKind question={question}>
        {!question.required && <span>{t("forms.question.optionalNote")}</span>}
      </QuestionKind>
      {answered && <AnswerValue question={question} answer={answer} />}
      {!answered && question.type === "checklist" && <OptionList options={question.options} />}
    </div>
  );
}
