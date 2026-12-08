import type { ChatSummary } from "@cpsdesk/contracts";
import { MessagesSquare, SearchX } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ChatRow } from "./chat-row";

interface ChatRowsProps {
  chats: readonly ChatSummary[];
  /** A search or tab is narrowing the list, so empty means "no match", not "no chats". */
  filtered: boolean;
  selectedId: string | undefined;
  onOpen: (chatId: string) => void;
}

/** The listed chats, or what an empty list means. */
export function ChatRows({ chats, filtered, selectedId, onOpen }: ChatRowsProps) {
  const { t } = useTranslation();
  if (chats.length === 0) {
    const Icon = filtered ? SearchX : MessagesSquare;
    return (
      <p className="grid justify-items-center gap-2 px-6 py-10 text-center text-ink-muted">
        <Icon className="size-7 text-ink-faint" aria-hidden />
        {t(filtered ? "messages.empty.noMatch" : "messages.empty.none")}
      </p>
    );
  }
  return (
    <ul>
      {chats.map((chat) => (
        <li key={chat.id}>
          <ChatRow chat={chat} selected={chat.id === selectedId} onOpen={onOpen} />
        </li>
      ))}
    </ul>
  );
}
