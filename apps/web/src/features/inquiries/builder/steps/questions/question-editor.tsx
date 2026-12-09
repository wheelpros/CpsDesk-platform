import { QUESTION_PROMPT_MAX_LENGTH } from "@cpsdesk/contracts";
import { useId } from "react";
import type { UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { useErrorOf } from "../../../common/use-error-of";
import type { InquiryFormValues } from "../../model/inquiry-form-schema";
import { ChecklistOptions } from "./checklist-options";
import { QuestionSettings } from "./question-settings";
import { QuestionToolbar } from "./question-toolbar";

interface QuestionEditorProps {
  form: UseFormReturn<InquiryFormValues>;
  index: number;
  total: number;
  /** Only the selected question is open; the rest show their heading. */
  open: boolean;
  onToggle: () => void;
  onMove: (to: number) => void;
  onRemove: () => void;
}

/** One question: its prompt, type and whether it is required; a checklist also has its choices. */
export function QuestionEditor(props: QuestionEditorProps) {
  const { form, index, total, open, onToggle, onMove, onRemove } = props;
  const { t } = useTranslation();
  const errorOf = useErrorOf(form);
  const bodyId = useId();
  const number = index + 1;

  return (
    <li className="grid gap-3.5 rounded-control border border-line bg-canvas p-4">
      <QuestionToolbar
        form={form}
        index={index}
        open={open}
        bodyId={bodyId}
        onToggle={onToggle}
        canMoveDown={index < total - 1}
        onMove={(step) => onMove(index + step)}
        onRemove={onRemove}
      />
      <div id={bodyId} hidden={!open} className="grid gap-3.5">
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
        {form.watch(`questions.${index}.type`) === "checklist" && (
          <ChecklistOptions form={form} index={index} />
        )}
        <QuestionSettings form={form} index={index} />
      </div>
    </li>
  );
}
