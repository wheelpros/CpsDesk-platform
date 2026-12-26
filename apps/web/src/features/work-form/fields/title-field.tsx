import { useFormContext } from "react-hook-form";
import { useErrorOf } from "@/shared/hooks/use-error-of";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";

/** The title of a post or a phase. */
export function TitleField({ label, maxLength }: { label: string; maxLength: number }) {
  const form = useFormContext<{ title: string }>();
  const errorOf = useErrorOf(form);
  return (
    <FormField label={label} error={errorOf("title")}>
      {({ id, describedBy, isInvalid }) => (
        <Input
          id={id}
          dir="auto"
          maxLength={maxLength}
          aria-required
          aria-describedby={describedBy}
          aria-invalid={isInvalid || undefined}
          {...form.register("title", { onChange: () => form.clearErrors("title") })}
        />
      )}
    </FormField>
  );
}
