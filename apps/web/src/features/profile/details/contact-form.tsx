import type { UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { SettingGroup } from "@/shared/ui/settings/setting-group";
import type { ContactValues } from "./contact-values";

interface ContactFormProps {
  form: UseFormReturn<ContactValues>;
  /** A demo's sample people go by their role, so there is no name to change. */
  hasName: boolean;
  /** People at a client company say what they do there; staff have a role already. */
  hasJobTitle: boolean;
  onSubmit: () => void;
}

/** Everyone can change their name. Clients can also change their job title. */
export function ContactForm({ form, hasName, hasJobTitle, onSubmit }: ContactFormProps) {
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
      <SettingGroup
        title={t("profile.details.title")}
        hint={hasName ? t("profile.details.hint") : undefined}
      >
        <div className="grid gap-x-7 gap-y-5 tablet:grid-cols-2">
          {hasName && (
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
          )}
          {hasJobTitle && (
            <FormField
              label={t("clientProfile.people.jobTitle")}
              error={errorOf("jobTitle")}
              help={t("clientProfile.people.jobTitleHint")}
            >
              {({ id, describedBy, placeholder, isInvalid }) => (
                <Input
                  id={id}
                  dir="auto"
                  autoComplete="organization-title"
                  placeholder={placeholder}
                  aria-describedby={describedBy}
                  aria-invalid={isInvalid || undefined}
                  {...field("jobTitle")}
                />
              )}
            </FormField>
          )}
        </div>
      </SettingGroup>
    </form>
  );
}
