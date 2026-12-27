import { useMutation, useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { GoogleNewcomer, Locale } from "@cpsdesk/contracts";
import { useAgencyName } from "@/shared/agency/agency-context";
import { ApiRequestError } from "@/shared/lib/api";
import { Button } from "@/shared/ui/button";
import { authApi } from "../auth-api";
import { GoogleSignIn } from "../google/google-sign-in";
import { FormStatus, PlainAuthLayout } from "../layout/auth-layout";
import { plainSubmit } from "../plain-form";
import { LogInPrompt } from "./log-in-prompt";
import { RequestForm, requestFailureKey } from "./request-form";
import { RequestNotice } from "./request-notice";
import { RequestSent } from "./request-sent";

/** Where Google brings someone without an account: it gave the name and email, the company is left. */
export function GoogleSignUpPage() {
  const { t } = useTranslation();
  const agency = useAgencyName();
  const newcomer = useQuery({
    queryKey: ["google-newcomer"],
    queryFn: authApi.googleNewcomer,
    retry: false,
    staleTime: Infinity,
    gcTime: 0,
  });

  if (newcomer.data?.isWaiting)
    return (
      <RequestNotice title={t("auth.requestWaitingTitle")}>
        {t("auth.requestWaiting", { agency })}
      </RequestNotice>
    );
  if (newcomer.data) return <FinishRequest newcomer={newcomer.data} />;

  return (
    <PlainAuthLayout title={t("auth.googleSignUpTitle")} switchPrompt={<LogInPrompt />}>
      {newcomer.isPending ? (
        <p role="status" className="text-center text-sm text-ink-muted">
          {t("shared.loading")}
        </p>
      ) : isExpired(newcomer.error) ? (
        <>
          <FormStatus kind="error">{t("auth.googleSignUpExpired")}</FormStatus>
          <GoogleSignIn />
        </>
      ) : (
        <>
          <FormStatus kind="error">{t(requestFailureKey(newcomer.error))}</FormStatus>
          <Button
            size="lg"
            className={`mt-5 ${plainSubmit}`}
            aria-busy={newcomer.isFetching}
            onClick={() => void newcomer.refetch()}
          >
            {t("shared.tryAgain")}
          </Button>
        </>
      )}
    </PlainAuthLayout>
  );
}

function FinishRequest({ newcomer }: { newcomer: GoogleNewcomer }) {
  const { t, i18n } = useTranslation();
  const agency = useAgencyName();
  const send = useMutation({ mutationFn: authApi.googleSignUp });
  if (send.isSuccess) return <RequestSent name={send.variables.name} withGoogle />;

  const hasExpired = send.isError && isExpired(send.error);
  return (
    <PlainAuthLayout
      title={t("auth.googleSignUpTitle")}
      hasOwnHeading
      switchPrompt={<LogInPrompt />}
      status={
        send.isError && (
          <FormStatus kind="error">
            {t(hasExpired ? "auth.googleSignUpExpired" : requestFailureKey(send.error))}
          </FormStatus>
        )
      }
    >
      <h1 className="text-2xl font-bold">{t("auth.googleSignUpTitle")}</h1>
      <p className="mt-2 mb-6 text-sm leading-normal text-ink-muted">
        {t("auth.googleSignUpLede", { agency })}
      </p>
      <RequestForm
        name={newcomer.name ?? ""}
        confirmedEmail={newcomer.email}
        isSending={send.isPending}
        onSend={({ name, company }) =>
          send.mutate({ name, company, locale: i18n.language as Locale })
        }
      />
      {hasExpired && <GoogleSignIn />}
    </PlainAuthLayout>
  );
}

/** Fifteen minutes passed, or the page was opened without Google. */
const isExpired = (error: Error) => error instanceof ApiRequestError && error.status === 410;
