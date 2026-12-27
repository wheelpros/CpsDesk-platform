import { INQUIRY_REFERENCE_MAX_LENGTH, type InquiryOwners } from "@cpsdesk/contracts";
import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { FormField } from "@/shared/ui/form-field";
import { FormCard } from "@/shared/ui/form-steps/form-card";
import { Input } from "@/shared/ui/input";
import { SwitchRow } from "@/shared/ui/switch-row";
import type { InquiryFormValues } from "../../model/inquiry-form-schema";
import { useErrorOf } from "@/shared/hooks/use-error-of";
import { InquiryStepHeading } from "../inquiry-step-heading";
import { ClosingDayField } from "./closing-day-field";
import { OwnerField } from "./owner-field";

interface SettingsStepProps {
  form: UseFormReturn<InquiryFormValues>;
  owners: InquiryOwners["items"];
  /** The saved closing day, which may stay even once past. */
  savedClosesOn: string | null;
}

/** Step three, the team's side: who follows the leads up, a reference, and when answers stop. */
export function SettingsStep({ form, owners, savedClosesOn }: SettingsStepProps) {
  const { t } = useTranslation();
  const errorOf = useErrorOf(form);
  return (
    <div className="grid gap-4.5">
      <InquiryStepHeading step="settings" />
      <FormCard>
        <OwnerField form={form} owners={owners} />
        <FormField
          label={t("inquiries.builder.reference")}
          help={t("inquiries.builder.referenceHint")}
          error={errorOf("reference")}
        >
          {({ id, describedBy, placeholder, isInvalid }) => (
            <Input
              id={id}
              dir="auto"
              maxLength={INQUIRY_REFERENCE_MAX_LENGTH}
              placeholder={placeholder}
              aria-describedby={describedBy}
              aria-invalid={isInvalid || undefined}
              {...form.register("reference", { onChange: () => form.clearErrors("reference") })}
            />
          )}
        </FormField>
      </FormCard>
      <FormCard>
        <Controller
          control={form.control}
          name="takingAnswers"
          render={({ field }) => (
            <SwitchRow
              label={t("inquiries.builder.takingAnswers")}
              hint={t("inquiries.builder.takingAnswersHint")}
              checked={field.value}
              onChange={field.onChange}
            />
          )}
        />
        <ClosingDayField form={form} savedClosesOn={savedClosesOn} />
      </FormCard>
    </div>
  );
}
