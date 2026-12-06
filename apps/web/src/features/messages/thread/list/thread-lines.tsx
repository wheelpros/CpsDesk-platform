import { useTranslation } from "react-i18next";
import { dayLabel } from "../../format/chat-time";

/** The date between days of messages. */
export function DayLine({ at }: { at: string }) {
  const { t, i18n } = useTranslation();
  return (
    <p className="my-2.5 flex justify-center">
      <span className="rounded-lg border border-line bg-surface px-2.5 py-0.5 text-xs text-ink-muted">
        {dayLabel(at, i18n.language, t)}
      </span>
    </p>
  );
}

/** Where the messages that were unread on opening begin. */
export function UnreadLine() {
  const { t } = useTranslation();
  return (
    <p data-unread-line className="my-2.5 flex scroll-mt-4 justify-center">
      <span className="rounded-lg bg-brand-soft px-3 py-0.5 text-xs font-bold text-ink">
        {t("messages.unreadLine")}
      </span>
    </p>
  );
}

/** Three dots in a bubble while the other side types. */
export function TypingBubble() {
  const { t } = useTranslation();
  return (
    <div className="mt-2 self-start rounded-xl rounded-ss-sm border border-line bg-surface px-3.5 py-2.5">
      <span className="flex gap-1" role="img" aria-label={t("messages.presence.typing")}>
        {[0, 150, 300].map((delay) => (
          <span
            key={delay}
            className="typing-dot size-1.5 rounded-full bg-ink-faint"
            style={{ animationDelay: `${delay}ms` }}
          />
        ))}
      </span>
    </div>
  );
}
