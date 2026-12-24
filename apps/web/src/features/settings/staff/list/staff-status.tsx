import type { StaffMember } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { useFormatDate } from "@/shared/lib/time/dates";
import { Badge } from "@/shared/ui/badge";
import { UndeliveredBadge } from "@/shared/ui/undelivered-badge";
import { daysLeft } from "./invitation-days";

const VARIANTS = {
  active: "success",
  invited: "neutral",
  expired: "warn",
  deactivated: "warn",
} as const;

/** Where they stand, and for an open invitation how long it still works. */
export function StaffStatus({ person }: { person: StaffMember }) {
  const { t } = useTranslation();
  const { status, invitationExpiresAt } = person;
  if (status === "invited" && person.emailFailed) return <UndeliveredBadge />;
  return (
    <div className="grid justify-items-start gap-1">
      <Badge variant={VARIANTS[status]}>{t(`settings.staff.status.${status}`)}</Badge>
      {status === "invited" && invitationExpiresAt && (
        <span className="text-xs text-ink-muted">
          {t("settings.staff.expiresIn", { count: daysLeft(invitationExpiresAt) })}
        </span>
      )}
    </div>
  );
}

export function LastSignIn({ person }: { person: StaffMember }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  return person.lastSignInAt ? formatDate(person.lastSignInAt) : t("settings.staff.never");
}
