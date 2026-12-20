import { CompanyLine } from "../counterpart/company-line";
import { RoleTag } from "../counterpart/role-tag";
import type { MessageSearchHit } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { CounterpartAvatar } from "../counterpart/counterpart-avatar";
import { listTime } from "../format/chat-time";

/** A message that holds the words: who the chat is with, when, and the text around them. */
export function MessageHitRow({ hit, onOpen }: { hit: MessageSearchHit; onOpen: () => void }) {
  const { t, i18n } = useTranslation();
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full items-start gap-3 px-3 py-2.5 text-start outline-none hover:bg-nav-hover focus-visible:ring-3 focus-visible:ring-focus/30"
    >
      <CounterpartAvatar counterpart={hit.counterpart} size="md" />
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="flex min-w-0 items-center gap-1.5">
          <bdi className="flex-1 truncate font-bold">{hit.counterpart.name}</bdi>
          <span dir="ltr" className="text-xs text-ink-muted">
            {listTime(hit.at, i18n.language, t)}
          </span>
        </span>
        <span className="flex min-w-0 items-center gap-1.5">
          <RoleTag person={hit.counterpart} />
          <CompanyLine person={hit.counterpart} />
        </span>
        <span className="line-clamp-2 text-[13px] text-ink-muted">
          <bdi className="font-bold">{hit.senderName}</bdi>: <bdi>{hit.snippet}</bdi>
        </span>
      </span>
    </button>
  );
}
