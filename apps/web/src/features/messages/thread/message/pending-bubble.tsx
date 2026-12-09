import { RotateCw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { LinkCard } from "../../links/link-card";
import type { OutgoingMessage } from "../../state/outbox";
import { MessageTicks } from "./message-ticks";
import { ReplyQuote } from "./reply-quote";

/** Your message on its way, with a clock; if it didn't go, a way to try again. */
export function PendingBubble({ item, onRetry }: { item: OutgoingMessage; onRetry: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="mt-2 flex max-w-[min(35rem,85%)] flex-col items-end self-end">
      <div className="min-w-24 rounded-xl rounded-se-sm bg-brand-tint px-2.5 pt-1.5 pb-1 opacity-80">
        {item.replyTo && (
          <ReplyQuote
            senderName={item.replyTo.sender.mine ? t("messages.you") : item.replyTo.sender.name}
            preview={item.replyTo.body}
            deleted={false}
            className="mb-1"
          />
        )}
        {item.link && <LinkCard card={item.link} opens={false} className="mb-1" />}
        <p className="wrap-break-word whitespace-pre-wrap">
          <bdi>{item.body}</bdi>
        </p>
        {!item.failed && (
          <span className="float-end ms-3 mt-0.5 inline-flex">
            <MessageTicks status="pending" />
          </span>
        )}
      </div>
      {item.failed && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-danger hover:underline"
        >
          <RotateCw className="size-3.5" aria-hidden />
          {t("messages.retry")}
        </button>
      )}
    </div>
  );
}
