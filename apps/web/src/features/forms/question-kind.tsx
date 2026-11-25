import type { FormQuestionType } from "@cpsdesk/contracts";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { QUESTION_ICON } from "./question-types";

interface QuestionKindProps {
  question: { type: FormQuestionType; single: boolean; options?: readonly string[] };
  children?: ReactNode;
}

/** "Checklist, 4 options, one answer": what kind of answer a question takes. */
export function QuestionKind({ question, children }: QuestionKindProps) {
  const { t } = useTranslation();
  const Icon = QUESTION_ICON[question.type];
  const options = question.options?.filter((option) => option.trim()).length ?? 0;
  return (
    <span className="flex flex-wrap items-center gap-x-1.5 text-[13px] text-ink-muted">
      <Icon className="size-3.5 shrink-0 text-(--tint)" aria-hidden />
      <span>{t(`forms.type.${question.type}`)}</span>
      {question.type === "checklist" && (
        <>
          <span>· {t("forms.question.options", { count: options })}</span>
          <span>· {t(question.single ? "forms.question.one" : "forms.question.several")}</span>
        </>
      )}
      {children}
    </span>
  );
}
