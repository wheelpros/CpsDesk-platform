import type { ChatSummary } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { useTypingIn } from "../state/typing-store";
import { MessageTicks } from "../thread/message/message-ticks";

/** The list's second line: typing…, or the last message with its ticks when it was yours. */
export function ChatPreview({ chat }: { chat: ChatSummary }) {
  const { t } = useTranslation();
  const typing = useTypingIn(chat.id);
  const last = chat.lastMessage;
  const tone = chat.unread > 0 ? "text-ink" : "text-ink-muted";
  if (typing)
    return <span className="flex-1 truncate text-success">{t("messages.presence.typing")}</span>;
  if (!last) return <span className="flex-1" />;
  return (
    <span className={cn("flex min-w-0 flex-1 items-center gap-1", tone)}>
      {last.status && <MessageTicks status={last.status} />}
      {last.deleted ? (
        <span className="truncate italic">{t("messages.deleted")}</span>
      ) : (
        <bdi className="truncate">{last.preview}</bdi>
      )}
    </span>
  );
}
