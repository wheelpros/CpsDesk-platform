import type { ReactNode } from "react";
import { useFormContext } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useErrorOf } from "@/shared/hooks/use-error-of";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";

/** A web address for the client to follow. */
export function LinkField({ maxLength, aside }: { maxLength: number; aside?: ReactNode }) {
  const { t } = useTranslation();
  const form = useFormContext<{ link: string }>();
  const errorOf = useErrorOf(form);
  return (
    <FormField label={t("workForm.link")} aside={aside} error={errorOf("link")}>
      {({ id, describedBy, isInvalid }) => (
        <Input
          id={id}
          type="url"
          dir="ltr"
          maxLength={maxLength}
          placeholder="https://"
          aria-describedby={describedBy}
          aria-invalid={isInvalid || undefined}
          {...form.register("link", { onChange: () => form.clearErrors("link") })}
        />
      )}
    </FormField>
  );
}
