import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useAgencyToday } from "@/shared/agency/agency-context";
import { DatePicker } from "@/shared/ui/date-picker";
import { FormField } from "@/shared/ui/form-field";
import type { InquiryFormValues } from "../../model/inquiry-form-schema";
import { useErrorOf } from "../../../common/use-error-of";

interface ClosingDayFieldProps {
  form: UseFormReturn<InquiryFormValues>;
  savedClosesOn: string | null;
}

/** The last day answers are taken, if any; a saved day that has passed may stay. */
export function ClosingDayField({ form, savedClosesOn }: ClosingDayFieldProps) {
  const { t } = useTranslation();
  const today = useAgencyToday();
  const errorOf = useErrorOf(form);
  const earliest = savedClosesOn && savedClosesOn < today ? savedClosesOn : today;
  return (
    <Controller
      control={form.control}
      name="closesOn"
      render={({ field }) => (
        <FormField
          label={t("inquiries.builder.closesOn")}
          hint={t("inquiries.builder.closesOnHint")}
          error={errorOf("closesOn")}
        >
          {({ id, describedBy, isInvalid }) => (
            <DatePicker
              id={id}
              value={field.value}
              onChange={(day) => {
                field.onChange(day);
                form.clearErrors("closesOn");
              }}
              min={earliest}
              placeholder={t("inquiries.builder.noClosingDay")}
              clearLabel={t("inquiries.builder.clearClosingDay")}
              describedBy={describedBy}
              invalid={isInvalid}
            />
          )}
        </FormField>
      )}
    />
  );
}
