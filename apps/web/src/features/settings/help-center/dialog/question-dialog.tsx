import { zodResolver } from "@hookform/resolvers/zod";
import {
  HELP_ANSWER_TEXT_MAX_LENGTH,
  HELP_QUESTION_MAX_LENGTH,
  type HelpQuestion,
} from "@cpsdesk/contracts";
import { useState } from "react";
import { FormProvider, useController, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { RichTextField } from "@/features/work-form/fields/rich-text-field";
import { useErrorOf } from "@/shared/hooks/use-error-of";
import { FormDialog } from "@/shared/ui/form-dialog";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { SwitchRow } from "@/shared/ui/switch-row";
import { questionForm, questionFormValues, type QuestionForm } from "./question-form-schema";
import { useSaveQuestion } from "./use-save-question";

interface QuestionDialogProps {
  /** null adds a question. */
  question: HelpQuestion | null;
  onClose: () => void;
  onSaved: () => void;
}

/** Writes a question and its answer, and whether clients see them yet. */
export function QuestionDialog({ question: latest, onClose, onSaved }: QuestionDialogProps) {
  const { t } = useTranslation();
  // The list refreshes behind the window; the form stays with what was opened.
  const [question] = useState(latest);
  const form = useForm<QuestionForm>({
    resolver: zodResolver(questionForm),
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: questionFormValues(question),
  });
  const hidden = useController({ control: form.control, name: "hidden" }).field;
  const errorOf = useErrorOf(form);
  const save = useSaveQuestion(question, onSaved);

  return (
    <FormProvider {...form}>
      <FormDialog
        title={t(question ? "helpCenter.write.editTitle" : "helpCenter.write.addTitle")}
        description={t("helpCenter.write.dialogDescription")}
        submitLabel={t(question ? "helpCenter.write.save" : "helpCenter.write.add")}
        changed={form.formState.isDirty}
        pending={save.isPending}
        error={save.failure}
        onSubmit={form.handleSubmit((values) => save.mutate(values))}
        onClose={onClose}
        className="tablet:max-w-160"
      >
        <FormField
          label={t("helpCenter.write.question")}
          help={t("helpCenter.write.questionHelp")}
          error={errorOf("question")}
        >
          {({ id, describedBy, isInvalid, placeholder }) => (
            <Input
              id={id}
              dir="auto"
              autoComplete="off"
              maxLength={HELP_QUESTION_MAX_LENGTH}
              placeholder={placeholder}
              aria-required
              aria-describedby={describedBy}
              aria-invalid={isInvalid || undefined}
              {...form.register("question", { onChange: () => form.clearErrors("question") })}
            />
          )}
        </FormField>
        <RichTextField<QuestionForm>
          name="answer"
          label={t("helpCenter.write.answer")}
          maxText={HELP_ANSWER_TEXT_MAX_LENGTH}
        />
        <SwitchRow
          label={t("helpCenter.write.show")}
          hint={t("helpCenter.write.showHint")}
          checked={!hidden.value}
          onChange={(show) => hidden.onChange(!show)}
        />
      </FormDialog>
    </FormProvider>
  );
}
