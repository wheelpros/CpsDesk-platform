import type { ManagedAnnouncementDetail } from "@cpsdesk/contracts";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { IncompleteListNote } from "../sent/incomplete-list-note";

const SHOWN = 12;

/** Who has it, for whoever manages it. Its recipients never see this. */
export function SentTo({ announcement }: { announcement: ManagedAnnouncementDetail }) {
  const { t } = useTranslation();
  const [all, setAll] = useState(false);
  const { people, everyone, peopleComplete, recipients } = announcement;
  const shown = all ? people : people.slice(0, SHOWN);
  return (
    <section
      aria-labelledby="announcement-sent-to"
      className="grid gap-2 border-t border-line pt-4"
    >
      <h3 id="announcement-sent-to" className="text-xs font-bold text-ink-muted">
        {t("announcements.detail.sentTo")}
      </h3>
      <p>
        {everyone && <>{t("announcements.compose.everyone")} · </>}
        {t("announcements.sent.recipientCount", { count: recipients })}
      </p>
      {shown.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {shown.map((person) => (
            <li key={person.id} className="max-w-full">
              <Badge variant="neutral" className="max-w-full whitespace-normal">
                <bdi className="[overflow-wrap:anywhere]">{person.name}</bdi>
              </Badge>
            </li>
          ))}
        </ul>
      )}
      {people.length > shown.length && (
        <Button
          variant="ghost"
          size="sm"
          className="justify-self-start"
          onClick={() => setAll(true)}
        >
          {t("announcements.detail.showAll", { total: people.length })}
        </Button>
      )}
      {!peopleComplete && <IncompleteListNote />}
    </section>
  );
}
