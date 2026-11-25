import type { UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { FormField } from "@/shared/ui/form-field";
import { PasswordInput } from "@/shared/ui/password-input";
import { PASSWORD_MIN_LENGTH, type NewPasswordForm } from "../fields";

/** New password and its confirmation, for reset and for accepting an invitation. */
export function NewPasswordFields<T extends NewPasswordForm>({ form }: { form: UseFormReturn<T> }) {
  const { t } = useTranslation();
  // The two fields exist on every form this is given.
  const typed = form as unknown as UseFormReturn<NewPasswordForm>;
  const { errors } = typed.formState;
  return (
    <>
      <FormField
        label={t("auth.newPassword")}
        hint={t("auth.passwordHint", { count: PASSWORD_MIN_LENGTH })}
        error={errors.password && t(errors.password.message!, { count: PASSWORD_MIN_LENGTH })}
      >
        {({ id, describedBy, isInvalid }) => (
          <PasswordInput
            id={id}
            size="lg"
            autoComplete="new-password"
            required
            aria-describedby={describedBy}
            aria-invalid={isInvalid || undefined}
            {...typed.register("password", { onChange: () => typed.clearErrors("password") })}
          />
        )}
      </FormField>
      <FormField
        label={t("auth.confirmPassword")}
        error={errors.confirm && t(errors.confirm.message!)}
      >
        {({ id, describedBy, isInvalid }) => (
          <PasswordInput
            id={id}
            size="lg"
            autoComplete="new-password"
            required
            aria-describedby={describedBy}
            aria-invalid={isInvalid || undefined}
            {...typed.register("confirm", { onChange: () => typed.clearErrors("confirm") })}
          />
        )}
      </FormField>
    </>
  );
}
