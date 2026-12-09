import type { AuditEvent } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { Avatar, AvatarFallback, initialOf } from "@/shared/ui/avatar";
import { eventTime } from "./event-day";
import { ActorRole, EventClient, EventTags } from "./event-meta";
import { EventSentence, useActorName } from "./event-sentence";

/** One change on a wide screen: who, the sentence, its tags and the time. */
export function EventRow({ event }: { event: AuditEvent }) {
  const { i18n } = useTranslation();
  const who = useActorName(event);
  return (
    <li className="flex items-start gap-3.5 border-t border-line px-6 py-3.5 first:border-t-0">
      <Avatar aria-hidden>
        <AvatarFallback>{initialOf(who)}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <p className="text-ink">
          <EventSentence event={event} />
        </p>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-ink-muted">
          <ActorRole actor={event.actor} />
          <EventClient event={event} />
          <EventTags event={event} />
        </p>
      </div>
      <time dateTime={event.createdAt} className="shrink-0 text-[13px] text-ink-muted tabular-nums">
        {eventTime(event.createdAt, i18n.language)}
      </time>
    </li>
  );
}
