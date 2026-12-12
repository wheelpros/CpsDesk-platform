import type { ReportPerson } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { PersonAvatar } from "./person-avatar";
import { usePersonName } from "./use-person-name";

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
