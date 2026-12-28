import type { DemoInvitation } from "@cpsdesk/contracts";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { FormStatus } from "@/features/auth/layout/auth-layout";
import { WelcomeLayout } from "@/features/auth/layout/welcome-layout";
import { plainSubmit } from "@/features/auth/plain-form";
import { ApiRequestError } from "@/shared/lib/api";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { formatDate } from "@/shared/lib/time/dates";
import { Button } from "@/shared/ui/button";
import { demoApi } from "../demo-api";
import { DemoEnded } from "./demo-closed";

const ASK_AGAIN_MS = 5_000;

/** Behind a visitor's personal link. Their days start with the button, not with the page. */
export function OpenDemoPage() {
  const { t } = useTranslation();
  const { code } = useParams({ from: "/try/$code" });
  const invitation = useQuery({
    queryKey: ["demo-invitation", code],
    queryFn: () => demoApi.look(code),
    refetchInterval: ({ state }) => (state.data?.state === "preparing" ? ASK_AGAIN_MS : false),
  });

  if (invitation.isPending)
    return (
      <WelcomeLayout
        title={t("demo.welcome.title")}
        lede={<p role="status">{t("demo.welcome.loading")}</p>}
      />
    );
  // One check that didn't get through doesn't take the page away; the next one follows shortly.
  if (invitation.isLoadingError || isUnknown(invitation.error))
    return <LinkProblem error={invitation.error!} onRetry={() => void invitation.refetch()} />;
  if (invitation.data.state === "ended")
    return <DemoEnded contactUrl={invitation.data.contactUrl} />;
  return <Welcome code={code} invitation={invitation.data} />;
}

function Welcome({ code, invitation }: { code: string; invitation: DemoInvitation }) {
  const { t, i18n } = useTranslation();
  const open = useMutation({
    mutationFn: () => demoApi.open(code),
    onSuccess: ({ url }) => window.location.assign(url),
  });
  const isPreparing = invitation.state === "preparing";
  // It stays busy after the answer, until the demo itself is on screen.
  const isOpening = open.isPending || open.isSuccess;

  return (
    <WelcomeLayout
      title={t("demo.welcome.title")}
      lede={t("demo.welcome.greeting", {
        name: isolate(invitation.visitorName),
        company: isolate(invitation.company),
      })}
    >
      <ul className="mb-7 list-disc space-y-2 ps-5 text-[15px] leading-normal">
        <li>{t("demo.welcome.own")}</li>
        <li>{openFor(invitation, t, i18n.language)}</li>
        <li>{t("demo.welcome.limits")}</li>
      </ul>
      <Button
        size="lg"
        className={plainSubmit}
        disabled={isPreparing}
        aria-busy={isOpening}
        onClick={() => !isOpening && open.mutate()}
      >
        {t(isOpening ? "demo.welcome.opening" : "demo.welcome.open")}
      </Button>
      <div className="min-h-5.5">
        {isPreparing && (
          <p role="status" className="mt-3.5 text-center text-[13px] text-ink-muted">
            {t("demo.welcome.preparing")}
          </p>
        )}
        {open.isError && (
          <FormStatus kind="error">
            {errorMessage(open.error, t, {}, "demo.welcome.failed")}
          </FormStatus>
        )}
      </div>
    </WelcomeLayout>
  );
}

function openFor({ days, endsAt }: DemoInvitation, t: TFunction, language: string): string {
  return endsAt
    ? t("demo.welcome.until", { date: isolate(formatDate(endsAt, language)) })
    : t("demo.welcome.days", { count: days });
}

const isUnknown = (error: Error | null): boolean =>
  error instanceof ApiRequestError && [400, 404].includes(error.status);

function LinkProblem({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const { t } = useTranslation();
  if (isUnknown(error))
    return (
      <WelcomeLayout title={t("demo.welcome.notFound")} lede={t("demo.welcome.notFoundBody")} />
    );
  return (
    <WelcomeLayout title={t("demo.welcome.title")}>
      <FormStatus kind="error">{errorMessage(error, t, {}, "demo.welcome.failed")}</FormStatus>
      <Button size="lg" className={`mt-5 ${plainSubmit}`} onClick={onRetry}>
        {t("shared.tryAgain")}
      </Button>
    </WelcomeLayout>
  );
}
