import { REPORT_TITLE_MAX_LENGTH } from "@cpsdesk/contracts";
import { useFormContext } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useErrorOf } from "@/shared/hooks/use-error-of";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";

/** The report's title, in whichever form holds one. */
export function TitleField() {
  const { t } = useTranslation();
  const form = useFormContext<{ title: string }>();
  const errorOf = useErrorOf(form);
  return (
    <FormField label={t("reports.form.title")} error={errorOf("title")}>
      {({ id, describedBy, isInvalid }) => (
        <Input
          id={id}
          dir="auto"
          maxLength={REPORT_TITLE_MAX_LENGTH}
          placeholder={t("reports.form.titlePlaceholder")}
          aria-required
          aria-describedby={describedBy}
          aria-invalid={isInvalid || undefined}
          {...form.register("title", { onChange: () => form.clearErrors("title") })}
        />
      )}
    </FormField>
  );
}
