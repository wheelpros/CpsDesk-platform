import { Link } from "@tanstack/react-router";
import { CircleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { plainSubmit } from "../plain-form";
import type { InvitationProblem } from "./invitation-problem";

interface InvitationNoticeProps {
  problem: InvitationProblem;
  isRetrying?: boolean;
  onRetry?: () => void;
}

/** What went wrong with the invitation, and the one thing to do about it. */
export function InvitationNotice({ problem, isRetrying, onRetry }: InvitationNoticeProps) {
  const { t } = useTranslation();
  return (
    <>
      <p
        role="alert"
        className="flex gap-3 rounded-control border border-line bg-surface p-4 text-sm leading-normal text-ink"
      >
        <CircleAlert aria-hidden className="mt-0.5 size-4.5 shrink-0 text-danger" />
        {t(problem.messageKey)}
      </p>
      {problem.canRetry && onRetry ? (
        <Button
          size="lg"
          className={`mt-5 ${plainSubmit}`}
          aria-busy={isRetrying}
          onClick={onRetry}
        >
          {t(isRetrying ? "auth.checkingInvitation" : "shared.tryAgain")}
        </Button>
      ) : (
        <Button asChild size="lg" className={`mt-5 ${plainSubmit}`}>
          <Link to="/sign-in">{t("auth.goToSignIn")}</Link>
        </Button>
      )}
    </>
  );
}
