import type { StaffMember } from "@cpsdesk/contracts";
import { Trans, useTranslation } from "react-i18next";
import { Avatar, AvatarFallback, AvatarImage, initialOf } from "@/shared/ui/avatar";

/** Photo, name and email, and the new address they still have to confirm. */
export function StaffPerson({ person }: { person: StaffMember }) {
  const { t } = useTranslation();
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
        {person.pendingEmail && (
          <span className="mt-0.5 text-xs wrap-anywhere text-ink-muted">
            <Trans
              t={t}
              i18nKey="settings.staffChanges.email.waiting"
              values={{ email: person.pendingEmail }}
              components={{ email: <span dir="ltr" className="font-bold" /> }}
            />
          </span>
        )}
      </div>
    </div>
  );
}
