import { useId, type ReactNode } from "react";
import type { FieldPathByValue, FieldValues } from "react-hook-form";
import { Controller, useFormContext } from "react-hook-form";
import { useErrorOf } from "@/shared/hooks/use-error-of";
import { FIELD_LABEL } from "@/shared/ui/form-field";
import { RichTextEditor } from "@/shared/ui/rich-text-editor";

interface RichTextFieldProps<V extends FieldValues> {
  name: FieldPathByValue<V, string>;
  label: string;
  /** Beside the label, such as who fills it in. */
  aside?: ReactNode;
  /** Longest text, not counting its formatting. */
  maxText: number;
}

/** The formatted words the client reads, with what is wrong with them under the editor. */
export function RichTextField<V extends FieldValues>({
  name,
  label,
  aside,
  maxText,
}: RichTextFieldProps<V>) {
  const form = useFormContext<V>();
  const error = useErrorOf(form)(name);
  const id = useId();
  return (
    <Controller
      control={form.control}
      name={name}
      render={({ field }) => (
        <div className="grid gap-2">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <span id={`${id}-label`} className={FIELD_LABEL}>
              {label}
            </span>
            {aside}
          </div>
          <RichTextEditor
            value={field.value}
            onChange={(html) => {
              form.clearErrors(name);
              field.onChange(html);
            }}
            labelId={`${id}-label`}
            maxText={maxText}
            describedBy={error ? `${id}-error` : undefined}
          />
          {error && (
            <p id={`${id}-error`} role="alert" className="text-[13px] text-danger">
              {error}
            </p>
          )}
        </div>
      )}
    />
  );
}
