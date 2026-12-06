import type { ChatPage, Message } from "@cpsdesk/contracts";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useSendMessage } from "../../composer/use-send-message";
import { useOutbox } from "../../state/outbox";
import { useTypingIn } from "../../state/typing-store";
import { MessageBubble } from "../message/message-bubble";
import type { MessageActions } from "../message/actions/message-menu";
import { PendingBubble } from "../message/pending-bubble";
import { DayLine, TypingBubble, UnreadLine } from "./thread-lines";
import { threadRows } from "./thread-rows";
import { useThreadScroll } from "./use-thread-scroll";

/** How long a message jumped to from a quote stays lit. */
const HIGHLIGHT_MS = 1_600;

interface MessageListProps extends MessageActions {
  chatId: string;
  messages: readonly Message[];
  theirs: ChatPage["theirs"];
  unreadFrom: number | null;
  hasOlder: boolean;
  loadingOlder: boolean;
  loadOlder: () => void;
}

/** The scrolling conversation: days, the unread line, messages, sends on their way, typing. */
export function MessageList({
  chatId,
  messages,
  theirs,
  unreadFrom,
  hasOlder,
  loadingOlder,
  loadOlder,
  ...actions
}: MessageListProps) {
  const { t } = useTranslation();
  const outgoing = useOutbox(chatId);
  const typing = useTypingIn(chatId);
  const { retry } = useSendMessage(chatId);
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const { scroller, topEdge, onScroll } = useThreadScroll({
    oldestKey: messages[0]?.id,
    newestKey: `${messages.at(-1)?.id}:${outgoing.length}:${typing}`,
    hasOlder,
    loadingOlder,
    loadOlder,
  });

  function jumpTo(messageId: string) {
    const target = document.getElementById(`message-${messageId}`);
    if (!target) return;
    target.scrollIntoView({ block: "center" });
    setHighlighted(messageId);
    setTimeout(() => setHighlighted(null), HIGHLIGHT_MS);
  }

  return (
    <div
      ref={scroller}
      onScroll={onScroll}
      role="log"
      aria-label={t("messages.conversation")}
      className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-canvas px-3 py-3 tablet:px-4.5"
    >
      <div ref={topEdge} aria-hidden className="h-px shrink-0" />
      {loadingOlder && <p className="py-2 text-center text-xs text-ink-muted">{t("loading")}</p>}
      {threadRows(messages, unreadFrom).map((row) =>
        row.kind === "day" ? (
          <DayLine key={row.key} at={row.at} />
        ) : row.kind === "unread" ? (
          <UnreadLine key={row.key} />
        ) : (
          <MessageBubble
            key={row.key}
            message={row.message}
            theirs={theirs}
            follows={row.follows}
            highlighted={highlighted === row.message.id}
            onQuoteClick={jumpTo}
            {...actions}
          />
        ),
      )}
      {outgoing.map((item) => (
        <PendingBubble key={item.clientRef} item={item} onRetry={() => retry(item)} />
      ))}
      {typing && <TypingBubble />}
    </div>
  );
}
