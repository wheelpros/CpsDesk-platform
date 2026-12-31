import { zodResolver } from "@hookform/resolvers/zod";
import { useLocation } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { Button } from "@/shared/ui/button";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { BackToSignIn } from "../layout/auth-links";
import { AuthLayout, FormStatus } from "../layout/auth-layout";
import { emailField } from "../fields";
import { authApi } from "@/features/auth/auth-api";
import { ResetLinkSent } from "./reset-link-sent";
import { sendFailureKey } from "./send-failure";
import { useSingleMutation } from "../use-single-mutation";

const forgotForm = z.object({ email: emailField });
type ForgotForm = z.infer<typeof forgotForm>;

export function ForgotPasswordPage() {
  const { t } = useTranslation();
  const typedEmail = useLocation({ select: (location) => location.state.email });
  const send = useSingleMutation(authApi.requestPasswordReset);
  const form = useForm<ForgotForm>({
    resolver: zodResolver(forgotForm),
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: { email: typedEmail ?? "" },
  });
  const { errors } = form.formState;
  const submit = form.handleSubmit((values) => send.mutate(values));

  if (send.isSuccess)
    return <ResetLinkSent request={send.variables} onUseOtherEmail={() => send.reset()} />;

  return (
    <AuthLayout title={t("auth.forgotTitle")} lede={t("auth.forgotLede")} footer={<BackToSignIn />}>
      <form onSubmit={submit} noValidate className="space-y-4.5">
        <FormField label={t("auth.email")} error={errors.email && t(errors.email.message!)}>
          {({ id, describedBy, isInvalid }) => (
            <Input
              id={id}
              size="lg"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder={t("auth.emailPlaceholder")}
              dir="ltr"
              required
              aria-describedby={describedBy}
              aria-invalid={isInvalid || undefined}
              {...form.register("email", {
                onChange: () => {
                  form.clearErrors("email");
                  send.reset();
                },
              })}
            />
          )}
        </FormField>
        <Button type="submit" size="lg" className="w-full" aria-busy={send.isPending}>
          {send.isPending ? t("auth.sendingLink") : t("auth.sendLink")}
        </Button>
        {send.isError && <FormStatus kind="error">{t(sendFailureKey(send.error))}</FormStatus>}
      </form>
    </AuthLayout>
  );
}
