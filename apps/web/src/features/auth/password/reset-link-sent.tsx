import type { RequestPasswordReset } from "@cpsdesk/contracts";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { authApi } from "@/features/auth/auth-api";
import { isolate } from "@/shared/lib/bidi";
import { Button } from "@/shared/ui/button";
import { AuthLayout, FormStatus } from "../layout/auth-layout";
import { BackToSignIn } from "../layout/auth-links";
import { useCountdown } from "../use-countdown";
import { useSingleMutation } from "../use-single-mutation";
import { sendFailureKey } from "./send-failure";

/** The API sends one link a minute, so the button waits as long. */
const RESEND_SECONDS = 60;

interface ResetLinkSentProps {
  request: RequestPasswordReset;
  onUseOtherEmail: () => void;
}

/** Takes the form's place once a link was asked for, so nobody sends the form again by accident. */
export function ResetLinkSent({ request, onUseOtherEmail }: ResetLinkSentProps) {
  const { t } = useTranslation();
  const wait = useCountdown(RESEND_SECONDS, true);
  const resend = useSingleMutation(authApi.requestPasswordReset, wait.restart);
  // The form had the focus and is gone; taking it here also reads the news out.
  const news = useRef<HTMLParagraphElement>(null);
  useEffect(() => news.current?.focus(), []);

  return (
    <AuthLayout
      title={t("auth.linkSentTitle")}
      lede={
        <p ref={news} tabIndex={-1} className="outline-none">
          {t("auth.linkSent", { email: isolate(request.email) })}
        </p>
      }
      footer={
        <>
          <BackToSignIn />
          <button
            type="button"
            onClick={onUseOtherEmail}
            className="cursor-pointer text-brand hover:underline"
          >
            {t("auth.useOtherEmail")}
          </button>
        </>
      }
    >
      <Button
        type="button"
        size="lg"
        variant="secondary"
        className="w-full"
        disabled={wait.left > 0 || resend.isPending}
        aria-busy={resend.isPending}
        onClick={() => resend.mutate(request)}
      >
        {wait.left > 0
          ? t("auth.sendLinkAgainIn", { seconds: wait.left })
          : t(resend.isPending ? "auth.sendingLink" : "auth.sendLinkAgain")}
      </Button>
      {resend.isSuccess && <FormStatus kind="success">{t("auth.linkSentAgain")}</FormStatus>}
      {resend.isError && <FormStatus kind="error">{t(sendFailureKey(resend.error))}</FormStatus>}
    </AuthLayout>
  );
}
