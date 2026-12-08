import { QUESTION_PROMPT_MAX_LENGTH } from "@cpsdesk/contracts";
import type { UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import type { InquiryFormValues } from "../../model/inquiry-form-schema";
import { useErrorOf } from "../../../common/use-error-of";
import { ChecklistOptions } from "./checklist-options";
import { QuestionSettings } from "./question-settings";
import { QuestionToolbar } from "./question-toolbar";

interface QuestionEditorProps {
  form: UseFormReturn<InquiryFormValues>;
  index: number;
  total: number;
  onMove: (to: number) => void;
  onRemove: () => void;
}

/** One question: its prompt, kind and whether it must be answered; a checklist also has its options. */
export function QuestionEditor({ form, index, total, onMove, onRemove }: QuestionEditorProps) {
  const { t } = useTranslation();
  const errorOf = useErrorOf(form);
  const type = form.watch(`questions.${index}.type`);
  const number = index + 1;

  return (
    <li className="grid gap-3.5 rounded-control border border-line bg-canvas p-4">
      <QuestionToolbar
        number={number}
        type={type}
        canMoveUp={index > 0}
        canMoveDown={index < total - 1}
        onMove={(step) => onMove(index + step)}
        onRemove={onRemove}
      />
      <FormField
        label={t("inquiries.builder.questions.prompt", { number })}
        error={errorOf(`questions.${index}.prompt`)}
      >
        {({ id, describedBy, isInvalid }) => (
          <Input
            id={id}
            dir="auto"
            maxLength={QUESTION_PROMPT_MAX_LENGTH}
            aria-required
            aria-describedby={describedBy}
            aria-invalid={isInvalid || undefined}
            {...form.register(`questions.${index}.prompt`, {
              onChange: () => form.clearErrors(`questions.${index}.prompt`),
            })}
          />
        )}
      </FormField>
      {type === "checklist" && <ChecklistOptions form={form} index={index} />}
      <QuestionSettings form={form} index={index} />
    </li>
  );
}
