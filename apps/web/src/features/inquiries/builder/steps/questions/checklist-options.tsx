import { INQUIRY_OPTION_LIMIT, QUESTION_OPTION_MAX_LENGTH } from "@cpsdesk/contracts";
import { Plus, X } from "lucide-react";
import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { FIELD_LABEL } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import type { InquiryFormValues } from "../../model/inquiry-form-schema";
import { useErrorOf } from "../../../common/use-error-of";

interface ChecklistOptionsProps {
  form: UseFormReturn<InquiryFormValues>;
  index: number;
}

/** A checklist's choices: each filled in and different from the rest. */
export function ChecklistOptions({ form, index }: ChecklistOptionsProps) {
  const { t } = useTranslation();
  const errorOf = useErrorOf(form);
  const name = `questions.${index}.options` as const;
  const error = errorOf(name);
  const errorId = `inquiry-q${index}-options-error`;

  return (
    <Controller
      control={form.control}
      name={name}
      render={({ field }) => {
        const options = field.value;
        const change = (next: string[]) => {
          field.onChange(next);
          form.clearErrors(name);
        };
        return (
          <fieldset className="grid gap-2" aria-describedby={error ? errorId : undefined}>
            <legend className={`mb-2 ${FIELD_LABEL}`}>
              {t("inquiries.builder.options.title")}
            </legend>
            {options.map((option, at) => (
              <div key={at} className="flex items-center gap-2">
                <Input
                  dir="auto"
                  value={option}
                  maxLength={QUESTION_OPTION_MAX_LENGTH}
                  aria-label={t("inquiries.builder.options.option", { number: at + 1 })}
                  aria-invalid={Boolean(error) || undefined}
                  onChange={(event) =>
                    change(options.map((old, other) => (other === at ? event.target.value : old)))
                  }
                  onBlur={field.onBlur}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("inquiries.builder.options.remove", { number: at + 1 })}
                  onClick={() => change(options.filter((_, other) => other !== at))}
                >
                  <X aria-hidden />
                </Button>
              </div>
            ))}
            {error && (
              <p id={errorId} role="alert" className="text-[13px] text-danger">
                {error}
              </p>
            )}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="justify-self-start"
              disabled={options.length >= INQUIRY_OPTION_LIMIT}
              onClick={() => change([...options, ""])}
            >
              <Plus aria-hidden />
              {t("inquiries.builder.options.add")}
            </Button>
          </fieldset>
        );
      }}
    />
  );
}
