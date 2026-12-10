import type { AuditEvent } from "@cpsdesk/contracts";
import { ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AreaIcon } from "../event/area-icon";
import { eventTime } from "./event-day";
import { EventSentence } from "../event/event-sentence";

/** One change on a phone: a compact row that opens its details in a sheet. */
export function PhoneEventRow({ event, onOpen }: { event: AuditEvent; onOpen: () => void }) {
  const { t, i18n } = useTranslation();
  return (
    <li className="border-t border-line first:border-t-0">
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={onOpen}
        className="flex w-full items-center gap-3 px-4 py-3 text-start focus-visible:outline-2 focus-visible:outline-focus"
      >
        <AreaIcon area={event.area} />
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-ink">
            <EventSentence event={event} plain />
          </span>
          <span className="mt-0.5 block text-[13px] text-ink-muted">
            <time dateTime={event.createdAt} className="tabular-nums">
              {eventTime(event.createdAt, i18n.language)}
            </time>
            {event.area && ` · ${t(`tracking.areas.${event.area}`)}`}
          </span>
        </span>
        <ChevronRight className="size-4 shrink-0 text-ink-faint rtl:-scale-x-100" aria-hidden />
      </button>
    </li>
  );
}
