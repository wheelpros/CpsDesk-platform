import { FORM_PROMPT_MAX_LENGTH } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { LineInput } from "../../common/line-field";
import { useBuilderContext } from "../builder-context";
import { CheckedField } from "../checks/checked-field";
import { fieldKey } from "../checks/checks";
import type { DraftQuestion } from "../draft/draft";
import { changeQuestion } from "../draft/draft-edits";
import { OptionEditor } from "./option-editor";
import { QuestionNumber } from "./question-number";
import { QuestionSettings } from "./question-settings";
import { QuestionTools } from "./question-tools";

interface QuestionEditorProps {
  question: DraftQuestion;
  number: number;
  isFirst: boolean;
  isLast: boolean;
}

/** An open question: its text, its options, its settings and what can be done with it. */
export function QuestionEditor({ question, number, isFirst, isLast }: QuestionEditorProps) {
  const { t } = useTranslation();
  const { draft, update } = useBuilderContext();
  return (
    <section
      aria-label={t("forms.builder.question", { number })}
      className="grid min-w-0 grid-cols-[1.75rem_minmax(0,1fr)] gap-2.5 rounded-2xl bg-[color-mix(in_srgb,var(--tint)_9%,var(--surface))] px-3 py-3.5 ring-2 ring-[color-mix(in_srgb,var(--tint)_45%,var(--surface))] tablet:gap-3 tablet:p-4"
    >
      <span className="grid h-11.5 items-center">
        <QuestionNumber questionKey={question.key} number={number} />
      </span>
      <div className="grid min-w-0 gap-3.5">
        <CheckedField name={fieldKey.prompt(question.key)}>
          {(control) => (
            <LineInput
              {...control}
              value={question.prompt}
              maxLength={FORM_PROMPT_MAX_LENGTH}
              placeholder={t("forms.builder.writeQuestion")}
              aria-label={t("forms.builder.questionText")}
              onChange={(event) =>
                update(changeQuestion(draft, question.key, { prompt: event.target.value }))
              }
              className="min-h-11.5 text-[17px] font-bold"
            />
          )}
        </CheckedField>
        {question.type === "checklist" && <OptionEditor question={question} />}
        <QuestionSettings question={question} />
        <QuestionTools question={question} isFirst={isFirst} isLast={isLast} />
      </div>
    </section>
  );
}
