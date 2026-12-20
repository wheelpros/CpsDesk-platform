import type { Message } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { listTime } from "../format/chat-time";

/** One line of the profile's chat: who, what, and when. */
export function RecentMessage({ message }: { message: Message }) {
  const { t, i18n } = useTranslation();
  return (
    <li className="flex items-baseline gap-3 py-2">
      <span className="w-28 shrink-0 truncate text-sm font-bold text-ink">
        {message.sender.mine ? t("messages.you") : <bdi>{message.sender.name}</bdi>}
      </span>
      {message.deleted ? (
        <span className="min-w-0 flex-1 truncate text-sm text-ink-muted italic">
          {t("messages.deleted")}
        </span>
      ) : (
        <bdi className="min-w-0 flex-1 truncate text-sm text-ink">{message.body}</bdi>
      )}
      <time dir="ltr" dateTime={message.createdAt} className="shrink-0 text-xs text-ink-muted">
        {listTime(message.createdAt, i18n.language, t)}
      </time>
    </li>
  );
}
