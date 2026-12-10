import type { ReportPerson } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { Avatar, AvatarFallback, AvatarImage, initialOf } from "@/shared/ui/avatar";

/** Someone's name, or that they have left once their account is deleted. */
export function usePersonName() {
  const { t } = useTranslation();
  return (person: Pick<ReportPerson, "name">) => person.name ?? t("reports.formerMember");
}

export function PersonAvatar({ person }: { person: ReportPerson }) {
  const nameOf = usePersonName();
  return (
    <Avatar>
      {person.photoUrl && <AvatarImage src={person.photoUrl} alt="" />}
      <AvatarFallback aria-hidden>{initialOf(nameOf(person))}</AvatarFallback>
    </Avatar>
  );
}

/** A person in a table cell: picture, name and role. */
export function PersonCell({ person }: { person: ReportPerson }) {
  const { t } = useTranslation();
  const nameOf = usePersonName();
  return (
    <span className="flex items-center gap-2.5">
      <PersonAvatar person={person} />
      <span className="grid min-w-0">
        <bdi className="truncate font-bold">{nameOf(person)}</bdi>
        {person.role && <span className="text-xs text-ink-muted">{t(`roles.${person.role}`)}</span>}
      </span>
    </span>
  );
}
