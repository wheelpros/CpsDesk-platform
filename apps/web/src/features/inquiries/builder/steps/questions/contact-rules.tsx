import { CONTACT_RULES, type ContactRule } from "@cpsdesk/contracts";
import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { FormCard } from "@/shared/ui/form-steps/form-card";
import { Segmented } from "@/shared/ui/segmented";
import type { InquiryFormValues } from "../../model/inquiry-form-schema";
import { useErrorOf } from "../../../common/use-error-of";

/** The name is always asked; email and phone are each required, optional or left out, but not both left out. */
export function ContactRules({ form }: { form: UseFormReturn<InquiryFormValues> }) {
  const { t } = useTranslation();
  const errorOf = useErrorOf(form);
  const options = CONTACT_RULES.map((value) => ({
    value,
    label: t(`inquiries.builder.contact.rules.${value}`),
  }));
  const ruleFor = (name: "emailRule" | "phoneRule") => (
    <Controller
      control={form.control}
      name={name}
      render={({ field }) => (
        <Segmented<ContactRule>
          label={t(`inquiries.builder.contact.${name}`)}
          value={field.value}
          options={options}
          onChange={(value) => {
            field.onChange(value);
            form.clearErrors("phoneRule");
          }}
        />
      )}
    />
  );
  const [emailRule, phoneRule] = form.watch(["emailRule", "phoneRule"]);
  /** Said as soon as both are off, not only on moving on. */
  const unreachable = emailRule === "off" && phoneRule === "off";
  const error =
    errorOf("phoneRule") ?? (unreachable ? t("inquiries.builder.errors.contact") : undefined);

  return (
    <FormCard id="inquiry-contact" title={t("inquiries.builder.contact.title")}>
      <p className="text-[13px] text-ink-muted">{t("inquiries.builder.contact.nameAlways")}</p>
      <div className="grid gap-4 tablet:grid-cols-2">
        {ruleFor("emailRule")}
        {ruleFor("phoneRule")}
      </div>
      {error && (
        <p role="alert" className="text-[13px] text-danger">
          {error}
        </p>
      )}
    </FormCard>
  );
}
