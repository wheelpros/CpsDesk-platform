import {
  FORM_PARAGRAPH_MAX_LENGTH,
  FORM_TEXT_MAX_LENGTH,
  type FormQuestion,
} from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { LineInput, LineTextarea } from "../../common/line-field";
import type { Answer } from "../answers";
import { answerId } from "../use-answer-flow";
import { noteIdOf } from "./answer-note";
import { ChoiceTiles } from "./choice-tiles";
import { FileDrop } from "./file-drop";

export interface AnswerControlProps {
  question: FormQuestion;
  value: Answer | undefined;
  onChange: (value: Answer | undefined) => void;
  /** A file that can't be taken, in words. */
  onProblem: (problem: string) => void;
  /** The id of the question's own text. */
  labelledBy: string;
  invalid: boolean;
  /** Alone on the page, or one of a section's. */
  size: "large" | "small";
}

/** The field a question is answered in, by its type. */
export function AnswerControl(props: AnswerControlProps) {
  const { question } = props;
  if (question.type === "checklist") return <ChoiceTiles {...props} />;
  if (question.type === "file") return <FileDrop {...props} />;
  return <TextAnswer {...props} />;
}

function TextAnswer({ question, value, onChange, labelledBy, invalid, size }: AnswerControlProps) {
  const { t } = useTranslation();
  const field = {
    id: answerId(question.id),
    "aria-labelledby": labelledBy,
    "aria-describedby": noteIdOf(question.id),
    "aria-invalid": invalid,
    "aria-required": question.required,
    value: typeof value === "string" ? value : "",
  };
  if (question.type === "text") {
    return (
      <LineInput
        {...field}
        maxLength={FORM_TEXT_MAX_LENGTH}
        placeholder={t("forms.answer.typeHere")}
        onChange={(event) => onChange(event.target.value)}
        className={cn(
          "line-strong",
          size === "large"
            ? "min-h-13 text-xl tablet:text-2xl"
            : "min-h-12 text-base tablet:text-lg",
        )}
      />
    );
  }
  return (
    <LineTextarea
      {...field}
      rows={4}
      maxLength={FORM_PARAGRAPH_MAX_LENGTH}
      placeholder={t("forms.answer.writeHere")}
      onChange={(event) => onChange(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
          event.preventDefault();
          event.currentTarget.form?.requestSubmit();
        }
      }}
      className={cn(
        "line-strong resize-y leading-relaxed",
        size === "large" ? "min-h-33 text-lg" : "min-h-27 text-base",
      )}
    />
  );
}
