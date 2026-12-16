import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { authApi } from "@/features/auth/auth-api";
import { newPasswordForm } from "@/features/auth/fields";
import { NewPasswordFields } from "@/features/auth/password/new-password-fields";
import { errorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import { DialogFooter } from "@/shared/ui/dialog";
import { FormField } from "@/shared/ui/form-field";
import { PasswordInput } from "@/shared/ui/password-input";
import { toast } from "@/shared/ui/sonner";

const changeForm = z
  .object({ current: z.string().min(1, "profile.password.currentRequired") })
  .and(newPasswordForm);
type ChangeForm = z.infer<typeof changeForm>;

/** Lives only while the dialog is open, so typed passwords go when it closes. */
export function ChangePasswordForm({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation();
  const form = useForm<ChangeForm>({
    resolver: zodResolver(changeForm),
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: { current: "", password: "", confirm: "" },
  });
  const change = useMutation({
    mutationFn: ({ current, password }: ChangeForm) =>
      authApi.changePassword({ currentPassword: current, newPassword: password }),
    onSuccess: () => {
      toast.success(t("profile.password.saved"));
      onDone();
    },
  });
  const error = form.formState.errors.current;

  return (
    <form
      noValidate
      className="grid gap-4"
      onSubmit={form.handleSubmit((values) => change.mutate(values))}
    >
      <FormField label={t("profile.password.current")} error={error && t(error.message!)}>
        {({ id, describedBy, isInvalid }) => (
          <PasswordInput
            id={id}
            size="lg"
            autoComplete="current-password"
            required
            aria-describedby={describedBy}
            aria-invalid={isInvalid || undefined}
            {...form.register("current", { onChange: () => form.clearErrors("current") })}
          />
        )}
      </FormField>
      <NewPasswordFields form={form} />
      {change.isError && (
        <p role="alert" className="text-[13px] text-danger">
          {errorMessage(change.error, t, {
            401: "profile.password.wrongCurrent",
            429: "auth.tooManyAttempts",
          })}
        </p>
      )}
      <DialogFooter>
        <Button type="button" variant="secondary" onClick={onDone}>
          {t("shared.cancel")}
        </Button>
        <Button type="submit" disabled={change.isPending} aria-busy={change.isPending}>
          {t("profile.password.change")}
        </Button>
      </DialogFooter>
    </form>
  );
}
