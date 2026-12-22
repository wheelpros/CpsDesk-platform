import type { StaffMember } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { Avatar, AvatarFallback, AvatarImage, initialOf } from "@/shared/ui/avatar";
import { Badge } from "@/shared/ui/badge";
import { UndeliveredBadge } from "@/shared/ui/undelivered-badge";

/** Photo, name and email. */
export function StaffPerson({ person }: { person: StaffMember }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar>
        {person.photoUrl && <AvatarImage src={person.photoUrl} alt="" />}
        <AvatarFallback>{initialOf(person.name)}</AvatarFallback>
      </Avatar>
      <div className="grid min-w-0">
        <bdi className="truncate text-[15px] font-bold tablet:text-[13px]">{person.name}</bdi>
        <span className="truncate text-xs text-ink-muted">
          <span dir="ltr">{person.email}</span>
        </span>
      </div>
    </div>
  );
}

const VARIANTS = { active: "success", invited: "neutral", deactivated: "warn" } as const;

export function StaffStatusBadge({ person }: { person: StaffMember }) {
  const { t } = useTranslation();
  const { status } = person;
  if (status === "invited" && person.emailFailed) return <UndeliveredBadge />;
  return <Badge variant={VARIANTS[status]}>{t(`settings.staff.status.${status}`)}</Badge>;
}
