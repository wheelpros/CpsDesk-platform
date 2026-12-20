import type { ChatPage, Message } from "@cpsdesk/contracts";
import { Trans, useTranslation } from "react-i18next";
import { useSendMessage } from "../../composer/use-send-message";
import { stillOnTheWay, useOutbox } from "../../state/outbox";
import { useTypingIn } from "../../state/typing-store";
import { MessageBubble } from "../message/message-bubble";
import type { MessageActions } from "../message/actions/message-menu";
import { PendingBubble } from "../message/pending-bubble";
import { DayLine, TypingBubble, UnreadLine } from "./thread-lines";
import { threadRows } from "./thread-rows";
import { useJumpToMessage } from "./use-jump-to-message";
import { useThreadScroll } from "./use-thread-scroll";

interface MessageListProps extends MessageActions {
  chatId: string;
  welcome: string | null;
  messages: readonly Message[];
  theirs: ChatPage["theirs"];
  unreadFrom: number | null;
  hasOlder: boolean;
  loadingOlder: boolean;
  loadOlder: () => void;
  /** A message to bring into view, such as a search result. */
  focusMessageId: string | null;
}

/** The scrolling conversation: days, the unread line, messages, sends on their way, typing. */
export function MessageList({
  chatId,
  welcome,
  messages,
  theirs,
  unreadFrom,
  hasOlder,
  loadingOlder,
  loadOlder,
  focusMessageId,
  ...actions
}: MessageListProps) {
  const { t } = useTranslation();
  const outgoing = stillOnTheWay(useOutbox(chatId), messages);
  const typing = useTypingIn(chatId);
  const { retry } = useSendMessage(chatId);
  const { scroller, topEdge, onScroll } = useThreadScroll({
    oldestKey: messages[0]?.id,
    newestKey: `${messages.at(-1)?.id}:${outgoing.length}:${typing}`,
    hasOlder,
    loadingOlder,
    loadOlder,
  });

  const { highlighted, jumpTo } = useJumpToMessage({
    messages,
    hasOlder,
    loadingOlder,
    loadOlder,
    focus: focusMessageId,
  });

  return (
    <div
      ref={scroller}
      onScroll={onScroll}
      role="log"
      aria-label={t("messages.conversation")}
      className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-canvas px-3 py-3 tablet:px-4.5"
    >
      <div ref={topEdge} aria-hidden className="h-px shrink-0" />
      {welcome && !messages.length && !outgoing.length && (
        <p className="m-auto max-w-xs px-3 text-center text-sm text-ink-muted wrap-anywhere">
          <Trans
            i18nKey="messages.startConversation"
            values={{ name: welcome }}
            components={{ name: <bdi className="font-bold text-ink" /> }}
          />
        </p>
      )}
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
