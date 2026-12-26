import { useMutation, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Trans, useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { Button } from "@/shared/ui/button";
import { authApi } from "../auth-api";
import { InvitationNotice } from "../invitation/invitation-notice";
import { WelcomeLayout } from "../layout/welcome-layout";
import { useLinkToken } from "../use-link-token";
import { emailChangeProblem, INCOMPLETE_LINK } from "./email-change-problem";

/** Where the link sent to a corrected address leads: nothing changes until its owner says so. */
export function ConfirmEmailPage() {
  const token = useLinkToken();
  if (token) return <Confirming token={token} />;
  return (
    <ConfirmLayout>
      <InvitationNotice problem={INCOMPLETE_LINK} />
    </ConfirmLayout>
  );
}

function Confirming({ token }: { token: string }) {
  const { t } = useTranslation();
  const change = useQuery({
    queryKey: ["email-change", token],
    queryFn: () => authApi.checkEmailChange(token),
    retry: false,
    staleTime: Infinity,
  });
  const confirm = useMutation({ mutationFn: () => authApi.confirmEmailChange(token) });

  if (change.isPending)
    return <ConfirmLayout lede={<p role="status">{t("auth.checkingLink")}</p>} />;
  if (change.isError)
    return (
      <ConfirmLayout>
        <InvitationNotice
          problem={emailChangeProblem(change.error)}
          isRetrying={change.isFetching}
          onRetry={() => void change.refetch()}
        />
      </ConfirmLayout>
    );

  const { name, email } = change.data;
  if (confirm.isSuccess)
    return (
      <ConfirmLayout
        title={t("auth.confirmEmail.doneTitle")}
        lede={
          <p role="status">
            <WithEmail i18nKey="auth.confirmEmail.doneLede" email={email} />
          </p>
        }
      >
        <Button asChild size="lg" className="w-full">
          <Link to="/sign-in">{t("auth.goToSignIn")}</Link>
        </Button>
      </ConfirmLayout>
    );
  if (confirm.isError)
    return (
      <ConfirmLayout>
        <InvitationNotice
          problem={emailChangeProblem(confirm.error)}
          isRetrying={confirm.isPending}
          onRetry={() => confirm.mutate()}
        />
      </ConfirmLayout>
    );
  return (
    <ConfirmLayout
      lede={<WithEmail i18nKey="auth.confirmEmail.lede" email={email} name={isolate(name)} />}
    >
      <Button
        size="lg"
        className="w-full"
        disabled={confirm.isPending}
        aria-busy={confirm.isPending}
        onClick={() => confirm.mutate()}
      >
        {t("auth.confirmEmail.action")}
      </Button>
    </ConfirmLayout>
  );
}

interface WithEmailProps {
  i18nKey: string;
  email: string;
  name?: string;
}

function WithEmail({ i18nKey, email, name }: WithEmailProps) {
  const { t } = useTranslation();
  return (
    <Trans
      t={t}
      i18nKey={i18nKey}
      values={{ email, name }}
      components={{ email: <span dir="ltr" className="font-bold text-ink" /> }}
    />
  );
}

interface ConfirmLayoutProps {
  title?: string;
  lede?: ReactNode;
  children?: ReactNode;
}

function ConfirmLayout({ title, ...props }: ConfirmLayoutProps) {
  const { t } = useTranslation();
  return <WelcomeLayout title={title ?? t("auth.confirmEmail.title")} {...props} />;
}
