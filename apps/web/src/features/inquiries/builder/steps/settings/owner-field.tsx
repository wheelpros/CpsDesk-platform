import type { InquiryOwners } from "@cpsdesk/contracts";
import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Combobox } from "@/shared/ui/combobox";
import { FormField } from "@/shared/ui/form-field";
import type { InquiryFormValues } from "../../model/inquiry-form-schema";
import { useErrorOf } from "../../../common/use-error-of";

interface OwnerFieldProps {
  form: UseFormReturn<InquiryFormValues>;
  owners: InquiryOwners["items"];
}

/** Who gets the email about each new lead and works the leads. */
export function OwnerField({ form, owners }: OwnerFieldProps) {
  const { t } = useTranslation();
  const errorOf = useErrorOf(form);
  return (
    <Controller
      control={form.control}
      name="ownerUserId"
      render={({ field }) => (
        <FormField
          label={t("inquiries.builder.owner")}
          hint={t("inquiries.builder.ownerHint")}
          error={errorOf("ownerUserId")}
        >
          {({ id, describedBy, isInvalid }) => (
            <Combobox
              id={id}
              label={t("inquiries.builder.owner")}
              placeholder={
                owners.find((owner) => owner.id === field.value)?.name ??
                t("inquiries.builder.pickOwner")
              }
              searchPlaceholder={t("inquiries.builder.searchPeople")}
              emptyText={t("inquiries.builder.noPeople")}
              options={owners.map((owner) => ({ value: owner.id, label: owner.name }))}
              onSelect={(option) => {
                field.onChange(option.value);
                form.clearErrors("ownerUserId");
              }}
              describedBy={describedBy}
              invalid={isInvalid}
              required
            />
          )}
        </FormField>
      )}
    />
  );
}
