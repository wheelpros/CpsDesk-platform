import type { FieldPath, FieldValues, UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";

/** A field's error in the reader's words, for any path, nested ones included. */
export function useErrorOf<T extends FieldValues>(form: UseFormReturn<T>) {
  const { t } = useTranslation();
  return (name: FieldPath<T>) => {
    const message = form.getFieldState(name, form.formState).error?.message;
    return message ? t(message) : undefined;
  };
}
