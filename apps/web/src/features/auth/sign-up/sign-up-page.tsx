import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { Locale } from "@cpsdesk/contracts";
import { authApi } from "@/features/auth/auth-api";
import { GoogleSignIn } from "../google/google-sign-in";
import { FormStatus, PlainAuthLayout } from "../layout/auth-layout";
import { LogInPrompt } from "./log-in-prompt";
import { RequestForm, requestFailureKey } from "./request-form";
import { RequestSent } from "./request-sent";

/** The original portal's Register tab: a client asks for an account, staff approve it. */
export function SignUpPage() {
  const { t, i18n } = useTranslation();
  const send = useMutation({ mutationFn: authApi.signUp });
  if (send.isSuccess) return <RequestSent name={send.variables.name} />;

  return (
    <PlainAuthLayout
      title={t("auth.signUpTitle")}
      switchPrompt={<LogInPrompt />}
      status={
        send.isError && <FormStatus kind="error">{t(requestFailureKey(send.error))}</FormStatus>
      }
    >
      <RequestForm
        isSending={send.isPending}
        onSend={(fields) => send.mutate({ ...fields, locale: i18n.language as Locale })}
      />
      <GoogleSignIn />
    </PlainAuthLayout>
  );
}
