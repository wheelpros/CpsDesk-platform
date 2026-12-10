import type { AuditEvent } from "@cpsdesk/contracts";
import { ChevronDown } from "lucide-react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { Avatar, AvatarFallback, initialOf } from "@/shared/ui/avatar";
import { Button } from "@/shared/ui/button";
import { ChangeTable } from "../details/change-table";
import { EventFacts } from "../details/event-facts";
import { eventTime } from "./event-day";
import { ActorRole, EventClient, EventTags } from "../event/event-meta";
import { EventSentence, useActorName } from "../event/event-sentence";

/** One change on a wide screen: who, the sentence, its tags and the time; details open below. */
export function EventRow({ event }: { event: AuditEvent }) {
  const { t, i18n } = useTranslation();
  const who = useActorName(event);
  const [open, setOpen] = useState(false);
  const detailsId = useId();
  return (
    <li className="border-t border-line px-6 py-3.5 first:border-t-0">
      <div className="flex items-start gap-3.5">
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
        <time
          dateTime={event.createdAt}
          className="mt-0.5 shrink-0 text-[13px] text-ink-muted tabular-nums"
        >
          {eventTime(event.createdAt, i18n.language)}
        </time>
        <Button
          variant="ghost"
          size="icon"
          className="-my-1 shrink-0"
          aria-expanded={open}
          aria-controls={detailsId}
          aria-label={open ? t("tracking.close") : t("tracking.open")}
          onClick={() => setOpen(!open)}
        >
          <ChevronDown className={cn("transition-transform", open && "rotate-180")} aria-hidden />
        </Button>
      </div>
      <div id={detailsId} hidden={!open} className="ms-12.5 mt-3 rounded-control bg-canvas/60 p-4">
        {open && (
          <>
            <ChangeTable changes={event.changes} />
            <EventFacts event={event} />
          </>
        )}
      </div>
    </li>
  );
}
