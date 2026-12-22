import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "@tanstack/react-router";
import { ArrowRight, Lock, User } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { Trans, useTranslation } from "react-i18next";
import { z } from "zod";
import type { Invitation } from "@cpsdesk/contracts";
import { Button } from "@/shared/ui/button";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { PasswordInput } from "@/shared/ui/password-input";
import { newPasswordField, PASSWORD_MIN_LENGTH } from "../fields";
import { FormStatus } from "../layout/auth-layout";
import { PasswordLengthHint } from "../password/password-length-hint";
import { plainField, plainForm, plainSubmit } from "../plain-form";
import { needsCode, type useAcceptInvitation } from "../use-session";
import { invitationProblem } from "./invitation-problem";

const acceptForm = z.object({
  name: z.string().trim().min(1, "auth.nameRequired").max(150, "auth.nameTooLong"),
  password: newPasswordField,
});
type AcceptFields = z.infer<typeof acceptForm>;

interface AcceptFormProps {
  token: string;
  invitation: Invitation;
  accept: ReturnType<typeof useAcceptInvitation>;
}

/** The invited person's name and first password; the email is the invitation's and stays as it is. */
export function AcceptForm({ token, invitation, accept }: AcceptFormProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const form = useForm<AcceptFields>({
    resolver: zodResolver(acceptForm),
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: { name: invitation.name, password: "" },
  });
  const { errors } = form.formState;
  const password = useWatch({ control: form.control, name: "password" });

  const submit = form.handleSubmit((fields) => {
    if (accept.isPending) return;
    accept.mutate(
      { token, ...fields },
      {
        onSuccess: (reply) =>
          void navigate({ to: needsCode(reply) ? "/two-step" : "/", replace: true }),
      },
    );
  });
  const clear = (field: keyof AcceptFields) => () => {
    form.clearErrors(field);
    if (accept.isError) accept.reset();
  };

  return (
    <form onSubmit={submit} noValidate className={plainForm}>
      <p className="text-sm leading-normal text-ink-muted">
        <Trans
          i18nKey="auth.signInWith"
          values={{ email: invitation.email }}
          components={{ email: <span dir="ltr" className="font-bold break-all text-ink" /> }}
        />
      </p>
      {/* Tells a password manager which account the new password belongs to. */}
      <input type="email" autoComplete="username" value={invitation.email} readOnly hidden />
      <FormField label={t("auth.yourName")} error={errors.name && t(errors.name.message!)}>
        {({ id, describedBy, isInvalid }) => (
          <Input
            id={id}
            size="lg"
            icon={User}
            className={plainField}
            autoComplete="name"
            dir="auto"
            required
            aria-describedby={describedBy}
            aria-invalid={isInvalid || undefined}
            {...form.register("name", { onChange: clear("name") })}
          />
        )}
      </FormField>
      <FormField
        label={t("auth.createPassword")}
        hint={<PasswordLengthHint length={password.length} />}
        error={errors.password && t(errors.password.message!, { count: PASSWORD_MIN_LENGTH })}
      >
        {({ id, describedBy, isInvalid }) => (
          <PasswordInput
            id={id}
            size="lg"
            icon={Lock}
            className={plainField}
            autoComplete="new-password"
            required
            aria-describedby={describedBy}
            aria-invalid={isInvalid || undefined}
            {...form.register("password", { onChange: clear("password") })}
          />
        )}
      </FormField>
      <Button type="submit" size="lg" className={plainSubmit} aria-busy={accept.isPending}>
        {accept.isPending ? (
          t("auth.settingUp")
        ) : (
          <>
            {t("auth.joinAction")}
            <ArrowRight aria-hidden className="size-4 rtl:rotate-180" />
          </>
        )}
      </Button>
      {accept.isError && <FormStatus kind="error">{t(acceptFailureKey(accept.error))}</FormStatus>}
    </form>
  );
}

/** Nothing was saved, so anything unexpected asks to try again rather than blaming the link. */
function acceptFailureKey(error: Error): string {
  const { messageKey } = invitationProblem(error);
  return messageKey === "auth.invitationCheckFailed" ? "errors.saveFailed" : messageKey;
}
