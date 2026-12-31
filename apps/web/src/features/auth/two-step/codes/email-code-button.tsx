import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import { FormAlert } from "@/shared/ui/form-alert";
import { useCountdown } from "../../use-countdown";

/** The API sends one code a minute, so the button waits as long. */
const RESEND_SECONDS = 60;

interface EmailCodeButtonProps {
  send: () => Promise<null>;
  /** A code went out just before this showed. */
  wasSent?: boolean;
  onSent?: () => void;
}

export function EmailCodeButton({ send, wasSent = false, onSent }: EmailCodeButtonProps) {
  const { t } = useTranslation();
  const wait = useCountdown(RESEND_SECONDS, wasSent);
  const email = useMutation({
    mutationFn: send,
    onSuccess: () => {
      wait.restart();
      onSent?.();
    },
  });
  const label = wasSent || email.isSuccess ? "twoStep.sendAgain" : "twoStep.sendCode";
  return (
    <div className="grid justify-items-start gap-2">
      <Button
        type="button"
        variant="secondary"
        disabled={wait.left > 0 || email.isPending}
        aria-busy={email.isPending}
        onClick={() => email.mutate()}
      >
        {wait.left > 0 ? t("twoStep.sendAgainIn", { seconds: wait.left }) : t(label)}
      </Button>
      <p role="status" className="text-xs text-ink-muted empty:hidden">
        {email.isSuccess && t("twoStep.codeSent")}
      </p>
      {email.isError && (
        <FormAlert>{errorMessage(email.error, t, { 429: "twoStep.tooManyCodes" })}</FormAlert>
      )}
    </div>
  );
}
