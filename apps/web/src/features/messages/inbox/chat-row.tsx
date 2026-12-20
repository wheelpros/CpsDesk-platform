import { RoleTag } from "../counterpart/role-tag";
import { CompanyLine } from "../counterpart/company-line";
import type { ChatSummary } from "@cpsdesk/contracts";
import { BellOff, Lock } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { CounterpartAvatar } from "../counterpart/counterpart-avatar";
import { listTime } from "../format/chat-time";
import { ChatPreview } from "./chat-preview";

interface ChatRowProps {
  chat: ChatSummary;
  selected: boolean;
  onOpen: (chatId: string) => void;
}

/** One chat in the list: who, the last message, when, and what is unread. */
export function ChatRow({ chat, selected, onOpen }: ChatRowProps) {
  const { t, i18n } = useTranslation();
  const last = chat.lastMessage;
  const hasUnread = chat.unread > 0;
  return (
    <button
      type="button"
      onClick={() => onOpen(chat.id)}
      aria-current={selected || undefined}
      className={cn(
        "flex w-full items-center gap-3 border-s-3 border-transparent px-3 py-2.5 text-start outline-none hover:bg-nav-hover focus-visible:ring-3 focus-visible:ring-focus/30",
        selected && "border-brand bg-brand-tint hover:bg-brand-tint",
      )}
    >
      <CounterpartAvatar counterpart={chat.counterpart} size="md" />
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="flex min-w-0 items-center gap-1.5">
          <bdi className="flex-1 truncate font-bold">{chat.counterpart.name}</bdi>
          {last && (
            <span
              dir="ltr"
              className={cn("text-xs text-ink-muted", hasUnread && "font-bold text-success")}
            >
              {listTime(last.at, i18n.language, t)}
            </span>
          )}
        </span>
        <span className="flex min-w-0 items-center gap-1.5">
          <RoleTag person={chat.counterpart} />
          <CompanyLine person={chat.counterpart} />
        </span>
        <span className="flex min-w-0 items-center gap-1.5">
          <ChatPreview chat={chat} />
          {chat.readOnly && (
            <Lock
              className="size-3.5 shrink-0 text-ink-faint"
              aria-label={t("messages.readOnly.short")}
            />
          )}
          {chat.mutedUntil && (
            <BellOff
              className="size-3.5 shrink-0 text-ink-faint"
              aria-label={t("messages.muted")}
            />
          )}
          {hasUnread && (
            <span className="grid h-5 min-w-5 place-items-center rounded-full bg-success px-1.5 text-[11px] font-bold text-on-solid">
              <span className="sr-only">{t("messages.unreadCount", { count: chat.unread })}</span>
              <span aria-hidden>{chat.unread}</span>
            </span>
          )}
        </span>
      </span>
    </button>
  );
}
