import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { formatList } from "@/shared/lib/lists";
import type { PeopleChanges } from "./people-draft";

const NAMED = 5;

interface PeopleNoteProps {
  changes: PeopleChanges;
  emailed: boolean;
}

/** What saving will do to the people involved, kept in step with the choices above it. */
export function PeopleNote({ changes: { added, removed }, emailed }: PeopleNoteProps) {
  const { t, i18n } = useTranslation();
  const listed = (people: PeopleChanges["added"]) => {
    const names = people.slice(0, NAMED).map((person) => isolate(person.name));
    const count = people.length - names.length;
    if (count > 0) names.push(t("announcements.sent.edit.people.others", { count }));
    return formatList(names, i18n.language);
  };
  const key = (change: "added" | "removed") =>
    `announcements.sent.edit.people.${change}${emailed ? "Emailed" : ""}` as const;
  const isMoving = added.length > 0 || removed.length > 0;
  return (
    <p role="status" className="rounded-control bg-canvas px-3 py-2.5 text-[13px]">
      {added.length > 0 && <>{t(key("added"), { names: listed(added) })} </>}
      {removed.length > 0 && <>{t(key("removed"), { names: listed(removed) })} </>}
      {t(`announcements.sent.edit.people.${isMoving ? "nobodyElse" : "same"}`)}
    </p>
  );
}
