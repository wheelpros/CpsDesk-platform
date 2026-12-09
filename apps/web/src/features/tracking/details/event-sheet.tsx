import type { AuditEvent } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { SheetDialog } from "@/shared/ui/sheet-dialog";
import { ActorRole, EventClient, EventTags } from "../event/event-meta";
import { EventSentence } from "../event/event-sentence";
import { ChangeTable } from "./change-table";
import { EventFacts } from "./event-facts";

/** A change in full on a phone: the sentence, its tags, what changed and when. */
export function EventSheet({ event, onClose }: { event: AuditEvent; onClose: () => void }) {
  const { t } = useTranslation();
  return (
    <SheetDialog title={<EventSentence event={event} />} onClose={onClose}>
      <p className="mb-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-ink-muted">
        <ActorRole actor={event.actor} />
        <EventClient event={event} />
        <EventTags event={event} />
      </p>
      <h3 className="mb-2 text-sm font-bold">{t("tracking.changed")}</h3>
      <ChangeTable changes={event.changes} />
      <EventFacts event={event} />
    </SheetDialog>
  );
}
