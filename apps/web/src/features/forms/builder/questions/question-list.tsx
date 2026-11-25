import { Fragment } from "react";
import { useTranslation } from "react-i18next";
import { useBuilderContext } from "../builder-context";
import { CheckNote } from "../checks/check-note";
import { fieldId, fieldKey } from "../checks/checks";
import { questionsOf, type DraftSection } from "../draft/draft";
import { InsertGap } from "./insert-gap";
import { KindPicker } from "./kind-picker";
import { QuestionEditor } from "./question-editor";
import { QuestionLine } from "./question-line";

/** A section's questions with a place to insert between any two. An empty one asks for its first. */
export function QuestionList({ section }: { section: DraftSection }) {
  const { draft, questionKey } = useBuilderContext();
  const firstNumber = questionsOf(draft).findIndex(({ key }) => key === section.questions[0]?.key);
  if (!section.questions.length) return <FirstQuestion section={section} />;
  return (
    <div className="grid px-3 pt-2 pb-4 tablet:px-6 tablet:pt-4 tablet:pb-5">
      <InsertGap index={0} count={section.questions.length} />
      {section.questions.map((question, i) => {
        const number = firstNumber + i + 1;
        return (
          <Fragment key={question.key}>
            {questionKey === question.key ? (
              <QuestionEditor
                question={question}
                number={number}
                isFirst={i === 0}
                isLast={i === section.questions.length - 1}
              />
            ) : (
              <QuestionLine question={question} number={number} />
            )}
            <InsertGap index={i + 1} count={section.questions.length} />
          </Fragment>
        );
      })}
    </div>
  );
}

function FirstQuestion({ section }: { section: DraftSection }) {
  const { t } = useTranslation();
  const { sectioned, errorOf } = useBuilderContext();
  const name = sectioned ? fieldKey.sectionQuestions(section.key) : fieldKey.questions;
  return (
    <div
      id={fieldId(fieldKey.questions)}
      tabIndex={-1}
      className="grid gap-1 rounded-[1.375rem] px-4 pt-5 pb-5 text-center outline-none tablet:px-6"
    >
      <p className="font-bold">
        {t(sectioned ? "forms.builder.emptySection" : "forms.builder.addFirst")}
      </p>
      <p className="mb-3 text-[13px] text-ink-muted">{t("forms.builder.whatKind")}</p>
      <KindPicker index={0} />
      <CheckNote check={errorOf(name)} />
    </div>
  );
}
