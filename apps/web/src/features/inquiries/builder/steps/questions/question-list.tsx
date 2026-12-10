import { INQUIRY_QUESTION_LIMIT, INQUIRY_QUESTION_TYPES } from "@cpsdesk/contracts";
import { Plus } from "lucide-react";
import { useFieldArray, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { FormCard } from "@/shared/ui/form-steps/form-card";
import type { InquiryFormValues } from "../../model/inquiry-form-schema";
import { blankQuestion } from "../../model/inquiry-values";
import { useErrorOf } from "@/shared/hooks/use-error-of";
import { QuestionEditor } from "./question-editor";
import { useOpenItem } from "@/shared/hooks/use-open-item";

interface QuestionListProps {
  form: UseFormReturn<InquiryFormValues>;
  leadCount: number;
}

/** The inquiry's own questions, in order, one open at a time, with a button per type to add another. */
export function QuestionList({ form, leadCount }: QuestionListProps) {
  const { t } = useTranslation();
  const errorOf = useErrorOf(form);
  const questions = useFieldArray({ control: form.control, name: "questions", keyName: "key" });
  const opened = useOpenItem(form.formState.errors.questions);
  const full = questions.fields.length >= INQUIRY_QUESTION_LIMIT;
  const listError = errorOf("questions");

  return (
    <FormCard
      id="inquiry-questions"
      title={t("inquiries.builder.questions.title", { count: questions.fields.length })}
    >
      {leadCount > 0 && (
        <p className="text-[13px] text-ink-muted">
          {t("inquiries.builder.questions.answersKept", { count: leadCount })}
        </p>
      )}
      <ol className="grid gap-3">
        {questions.fields.map((question, index) => (
          <QuestionEditor
            key={question.key}
            form={form}
            index={index}
            total={questions.fields.length}
            open={opened.open === index}
            onToggle={() => opened.toggle(index)}
            onMove={(to) => {
              questions.move(index, to);
              opened.moved(index, to);
            }}
            onRemove={() => {
              questions.remove(index);
              opened.removed(index);
            }}
          />
        ))}
      </ol>
      {listError && (
        <p role="alert" className="text-[13px] text-danger">
          {listError}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {INQUIRY_QUESTION_TYPES.map((type) => (
          <Button
            key={type}
            type="button"
            variant="secondary"
            size="sm"
            disabled={full}
            onClick={() => {
              questions.append(blankQuestion(type));
              opened.added(questions.fields.length);
              form.clearErrors("questions");
            }}
          >
            <Plus aria-hidden />
            {t(`inquiries.builder.questions.add.${type}`)}
          </Button>
        ))}
      </div>
      {full && (
        <p className="text-xs text-ink-muted">
          {t("inquiries.builder.questions.full", { count: INQUIRY_QUESTION_LIMIT })}
        </p>
      )}
    </FormCard>
  );
}
