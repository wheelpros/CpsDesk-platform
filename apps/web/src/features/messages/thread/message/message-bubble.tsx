import type { ChatPage, Message } from "@cpsdesk/contracts";
import { Ban } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { clockTime } from "../../format/chat-time";
import { LinkCard } from "../../links/link-card";
import { MessageMenu, type MessageActions } from "./actions/message-menu";
import { statusFor } from "./message-status";
import { MessageTicks } from "./message-ticks";
import { ReplyQuote } from "./reply-quote";

interface MessageBubbleProps extends MessageActions {
  message: Message;
  theirs: ChatPage["theirs"];
  /** The same sender's message just before: sits closer, without the corner. */
  follows: boolean;
  highlighted: boolean;
  onQuoteClick: (messageId: string) => void;
}

/** One message: yours on the end side in your colour, theirs on the start side. */
export function MessageBubble({
  message,
  theirs,
  follows,
  highlighted,
  onQuoteClick,
  ...actions
}: MessageBubbleProps) {
  const { t, i18n } = useTranslation();
  const mine = message.sender.mine;
  const hasMenu = !message.deleted && (mine || actions.onReply);
  return (
    <div
      id={`message-${message.id}`}
      className={cn(
        "flex max-w-[min(35rem,85%)] flex-col",
        mine ? "self-end" : "self-start",
        follows && "mt-2",
      )}
    >
      <div
        className={cn(
          "group relative min-w-24 rounded-xl px-2.5 pt-1.5 pb-1 shadow-xs",
          mine ? "bg-brand-tint" : "border border-line bg-surface",
          !follows && (mine ? "rounded-se-sm" : "rounded-ss-sm"),
          highlighted && "ring-3 ring-highlight",
        )}
      >
        {message.replyTo && (
          <ReplyQuote
            {...message.replyTo}
            onClick={() => onQuoteClick(message.replyTo!.id)}
            className="mb-1"
          />
        )}
        {message.link && <LinkCard card={message.link} className="mb-1" />}
        {message.deleted ? (
          <span className="inline-flex items-center gap-1 text-ink-muted italic">
            <Ban className="size-3.5" aria-hidden />
            {t("messages.deleted")}
          </span>
        ) : (
          <p className="ps-6 wrap-break-word whitespace-pre-wrap">
            <bdi>{message.body}</bdi>
          </p>
        )}
        <span className="float-end ms-3 mt-0.5 inline-flex items-center gap-1 text-[11px] text-ink-muted">
          {message.editedAt && !message.deleted && (
            <span className="italic">{t("messages.editedMark")}</span>
          )}
          <time dir="ltr" dateTime={message.createdAt}>
            {clockTime(message.createdAt, i18n.language)}
          </time>
          {mine && !message.deleted && <MessageTicks status={statusFor(message.seq, theirs)} />}
        </span>
        {hasMenu && <MessageMenu message={message} {...actions} />}
      </div>
    </div>
  );
}
