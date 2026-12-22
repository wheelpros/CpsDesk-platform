import { useMutation } from "@tanstack/react-query";
import { Send, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { MyTeam } from "@cpsdesk/contracts";
import { errorMessage } from "@/shared/lib/error-message";
import { useFormatDate } from "@/shared/lib/time/dates";
import { toast } from "@/shared/ui/sonner";
import { UndeliveredBadge } from "@/shared/ui/undelivered-badge";
import { companyApi } from "../company-api";
import { RowAction } from "./row-action";
import { TeamRow } from "./team-row";

interface InviteListProps {
  invites: MyTeam["invites"];
  onChange: (team: MyTeam) => void;
}

/** Invitations nobody has used yet: send one again, or revoke it. */
export function InviteList({ invites, onChange }: InviteListProps) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  const resend = useMutation({
    mutationFn: companyApi.resend,
    onSuccess: (next) => {
      onChange(next);
      toast.success(t("companySettings.team.resent"));
    },
  });
  const revoke = useMutation({
    mutationFn: companyApi.revoke,
    onSuccess: (next) => {
      onChange(next);
      toast.warning(t("companySettings.team.revoked"));
    },
  });
  const failure = resend.error ?? revoke.error;

  return (
    <>
      <ul>
        {invites.map((invite) => (
          <TeamRow
            key={invite.id}
            initial={invite.email}
            name={
              <>
                <span dir="ltr" className="break-all">
                  {invite.email}
                </span>
                {invite.emailFailed && <UndeliveredBadge />}
              </>
            }
            detail={
              <>
                {invite.jobTitle && (
                  <>
                    <bdi className="text-ink">{invite.jobTitle}</bdi>
                    {" · "}
                  </>
                )}
                {invite.expired
                  ? t("clientProfile.people.expired")
                  : t("companySettings.team.sentOn", { date: formatDate(invite.sentAt) })}
              </>
            }
            actions={
              <>
                <RowAction
                  label={t("companySettings.team.resendTo", { email: invite.email })}
                  icon={<Send className="rtl:-scale-x-100" aria-hidden />}
                  disabled={resend.isPending}
                  onClick={() => resend.mutate(invite.id)}
                />
                <RowAction
                  isDanger
                  label={t("companySettings.team.revokeFor", { email: invite.email })}
                  icon={<Trash2 aria-hidden />}
                  disabled={revoke.isPending}
                  onClick={() => revoke.mutate(invite.id)}
                />
              </>
            }
          />
        ))}
      </ul>
      {failure && (
        <p role="alert" className="text-[13px] text-danger">
          {errorMessage(failure, t, { 409: "companySettings.team.full" })}
        </p>
      )}
    </>
  );
}
