import type { UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import type { MeetingFormValues } from "./meeting-form-schema";

/** A field's message in the reader's language, if it has one. */
export function useFormError(values: UseFormReturn<MeetingFormValues>) {
  const { t } = useTranslation();
  const { errors } = values.formState;
  return (name: keyof MeetingFormValues) => {
    const message = errors[name]?.message;
    return message ? t(message) : undefined;
  };
}
