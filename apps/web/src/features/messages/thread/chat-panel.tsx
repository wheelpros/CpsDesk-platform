import type { LinkOption, Message } from "@cpsdesk/contracts";
import { useState } from "react";
import { Composer } from "../composer/composer";
import type { ComposerMode } from "../composer/composer-mode";
import { ReadOnlyBar } from "../composer/read-only-bar";
import { DetailsSlot, ROOMY_QUERY } from "../details/details-slot";
import { UnavailableChat } from "./unavailable-chat";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { ChatHeader } from "./chat-header";
import { MessageList } from "./list/message-list";
import { DeleteMessageDialog } from "./message/actions/delete-message-dialog";
import { useChangeMessage } from "./message/actions/use-change-message";
import { useMarkRead } from "./use-mark-read";
import { useThread, useUnreadFrom } from "./use-thread";

interface ChatPanelProps {
  chatId: string;
  initialLink: LinkOption | null;
  focusMessageId: string | null;
  onBack: () => void;
}

/** One open chat: its header, the conversation, the box, and its details beside it. */
export function ChatPanel({ chatId, initialLink, focusMessageId, onBack }: ChatPanelProps) {
  const { query, newest, messages } = useThread(chatId);
  const unreadFrom = useUnreadFrom(newest);
  const [mode, setMode] = useState<ComposerMode>(null);
  // Kept here, as the page drops it from the address once the chat is open.
  const [firstLink] = useState(initialLink);
  const [deleting, setDeleting] = useState<Message | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(() => window.matchMedia(ROOMY_QUERY).matches);
  const { remove } = useChangeMessage(chatId);
  useMarkRead(chatId, messages);

  if (query.isError) return <UnavailableChat error={query.error} onBack={onBack} />;
  if (!newest)
    return (
      <div className="flex-1">
        <LoadingRows rows={6} />
      </div>
    );

  const { chat } = newest;
  return (
    <>
      <section aria-label={chat.counterpart.name} className="flex min-w-0 flex-1 flex-col">
        <ChatHeader
          page={newest}
          detailsOpen={detailsOpen}
          onToggleDetails={() => setDetailsOpen((open) => !open)}
          onBack={onBack}
        />
        <MessageList
          welcome={chat.readOnly ? null : chat.counterpart.name}
          chatId={chatId}
          messages={messages}
          theirs={newest.theirs}
          unreadFrom={unreadFrom}
          hasOlder={query.hasNextPage}
          loadingOlder={query.isFetchingNextPage}
          loadOlder={() => void query.fetchNextPage()}
          focusMessageId={focusMessageId}
          onReply={chat.readOnly ? undefined : (message) => setMode({ kind: "reply", message })}
          onEdit={(message) => setMode({ kind: "edit", message })}
          onDelete={setDeleting}
        />
        {chat.readOnly ? (
          <ReadOnlyBar person={chat.counterpart} />
        ) : (
          <Composer
            recipient={chat.counterpart.name}
            chatId={chatId}
            mode={mode}
            onModeChange={setMode}
            initialLink={firstLink}
          />
        )}
      </section>
      <DetailsSlot page={newest} open={detailsOpen} onOpenChange={setDetailsOpen} />
      <DeleteMessageDialog
        message={deleting}
        pending={remove.isPending}
        onConfirm={(message) => remove.mutate(message, { onSuccess: () => setDeleting(null) })}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}
