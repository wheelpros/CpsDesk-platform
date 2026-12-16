import type { UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { SettingGroup } from "@/shared/ui/settings/setting-group";
import type { ContactValues } from "./contact-values";

interface ContactFormProps {
  form: UseFormReturn<ContactValues>;
  /** People at a client company say what they do there; staff have a role already. */
  hasJobTitle: boolean;
  onSubmit: () => void;
}

/** Everyone changes their own name, phone and WhatsApp; clients their role too. */
export function ContactForm({ form, hasJobTitle, onSubmit }: ContactFormProps) {
  const { t } = useTranslation();
  const { errors } = form.formState;
  const errorOf = (name: keyof ContactValues) => errors[name] && t(errors[name].message!);
  const field = (name: keyof ContactValues) =>
    form.register(name, { onChange: () => form.clearErrors(name) });

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <SettingGroup title={t("profile.details.title")} hint={t("profile.details.hint")}>
        <div className="grid gap-x-7 gap-y-5 tablet:grid-cols-2">
          <div className={hasJobTitle ? undefined : "tablet:col-span-2"}>
            <FormField label={t("profile.details.name")} error={errorOf("name")}>
              {({ id, describedBy, isInvalid }) => (
                <Input
                  id={id}
                  dir="auto"
                  autoComplete="name"
                  aria-describedby={describedBy}
                  aria-invalid={isInvalid || undefined}
                  {...field("name")}
                />
              )}
            </FormField>
          </div>
          {hasJobTitle && (
            <FormField
              label={t("clientProfile.people.jobTitle")}
              error={errorOf("jobTitle")}
              hint={t("clientProfile.people.jobTitleHint")}
            >
              {({ id, describedBy, isInvalid }) => (
                <Input
                  id={id}
                  dir="auto"
                  autoComplete="organization-title"
                  aria-describedby={describedBy}
                  aria-invalid={isInvalid || undefined}
                  {...field("jobTitle")}
                />
              )}
            </FormField>
          )}
          <FormField label={t("clientProfile.details.phone")} error={errorOf("phone")}>
            {({ id, describedBy, isInvalid }) => (
              <Input
                id={id}
                type="tel"
                dir="ltr"
                autoComplete="tel"
                aria-describedby={describedBy}
                aria-invalid={isInvalid || undefined}
                {...field("phone")}
              />
            )}
          </FormField>
          <FormField
            label={t("clientProfile.details.whatsapp")}
            error={errorOf("whatsapp")}
            hint={t("profile.details.whatsappHint")}
          >
            {({ id, describedBy, isInvalid }) => (
              <Input
                id={id}
                type="tel"
                dir="ltr"
                aria-describedby={describedBy}
                aria-invalid={isInvalid || undefined}
                {...field("whatsapp")}
              />
            )}
          </FormField>
        </div>
      </SettingGroup>
    </form>
  );
}
