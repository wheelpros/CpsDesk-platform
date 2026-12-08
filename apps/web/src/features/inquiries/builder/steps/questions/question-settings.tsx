import type { InquiryQuestionType } from "@cpsdesk/contracts";
import { INQUIRY_QUESTION_TYPES } from "@cpsdesk/contracts";
import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Segmented } from "@/shared/ui/segmented";
import { SwitchRow } from "@/shared/ui/switch-row";
import type { InquiryFormValues } from "../../model/inquiry-form-schema";

interface QuestionSettingsProps {
  form: UseFormReturn<InquiryFormValues>;
  index: number;
}

/** The question's kind, whether it must be answered, and for a checklist whether one choice or several. */
export function QuestionSettings({ form, index }: QuestionSettingsProps) {
  const { t } = useTranslation();
  const isChecklist = form.watch(`questions.${index}.type`) === "checklist";
  const types = INQUIRY_QUESTION_TYPES.map((value) => ({
    value,
    label: t(`inquiries.builder.questions.types.${value}`),
  }));
  /** A checklist starts with two empty options to fill; other kinds have none. */
  const changeType = (type: InquiryQuestionType) => {
    form.setValue(`questions.${index}.type`, type, { shouldDirty: true });
    const options = form.getValues(`questions.${index}.options`);
    if (type === "checklist" && options.length === 0) {
      form.setValue(`questions.${index}.options`, ["", ""], { shouldDirty: true });
    }
    form.clearErrors(`questions.${index}.options`);
  };

  return (
    <div className="grid gap-3.5">
      <Controller
        control={form.control}
        name={`questions.${index}.type`}
        render={({ field }) => (
          <Segmented<InquiryQuestionType>
            label={t("inquiries.builder.questions.type")}
            value={field.value}
            options={types}
            onChange={changeType}
          />
        )}
      />
      <Controller
        control={form.control}
        name={`questions.${index}.required`}
        render={({ field }) => (
          <SwitchRow
            label={t("inquiries.builder.questions.required")}
            hint={t("inquiries.builder.questions.requiredHint")}
            checked={field.value}
            onChange={field.onChange}
          />
        )}
      />
      {isChecklist && (
        <Controller
          control={form.control}
          name={`questions.${index}.single`}
          render={({ field }) => (
            <SwitchRow
              label={t("inquiries.builder.questions.single")}
              hint={t("inquiries.builder.questions.singleHint")}
              checked={field.value}
              onChange={field.onChange}
            />
          )}
        />
      )}
    </div>
  );
}
