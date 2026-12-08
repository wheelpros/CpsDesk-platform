import { getRouteApi, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { SearchBox } from "./search/search-box";
import { InboxColumn } from "./inbox/inbox-column";
import { NewChatPicker } from "./inbox/new-chat-picker";
import { NotificationSettings } from "./settings/notification-settings";
import { ChatPanel } from "./thread/chat-panel";
import { EmptyChat } from "./thread/empty-chat";

const route = getRouteApi("/app/messages");

/**
 * Messages, as an inbox with details: the chat list, the open chat and who
 * it is with. On a phone the list and the chat take turns.
 */
export function MessagesPage() {
  const { t } = useTranslation();
  const { chat: openId, at, link } = route.useSearch();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  useEffect(() => {
    if (link) void navigate({ to: "/messages", search: { chat: openId, at }, replace: true });
  }, [link, openId, at, navigate]);

  const openChat = (chatId: string | undefined) =>
    void navigate({ to: "/messages", search: { chat: chatId } });

  return (
    <div
      className={cn(
        "-mx-4 -my-5 flex h-[calc(100dvh-3.625rem)] flex-col bg-surface",
        "tablet:m-0 tablet:h-[calc(100dvh-3rem)] tablet:overflow-hidden tablet:rounded-panel tablet:border tablet:border-line wide:h-[calc(100dvh-4.375rem)]",
      )}
    >
      <header
        className={cn(
          "flex flex-wrap items-center gap-3 border-b border-line px-4 py-3 tablet:flex-nowrap tablet:gap-4",
          openId && "max-tablet:hidden",
        )}
      >
        <h1 className="text-xl font-extrabold">{t("messages.title")}</h1>
        <SearchBox
          value={search}
          onChange={setSearch}
          className="order-3 basis-full tablet:order-none tablet:max-w-120 tablet:basis-auto tablet:flex-1"
        />
        <div className="ms-auto flex items-center gap-1.5">
          <NotificationSettings />
          <NewChatPicker onOpen={openChat} />
        </div>
      </header>
      <div className="flex min-h-0 flex-1">
        <div
          className={cn(
            "flex w-full flex-col tablet:w-82.5 tablet:shrink-0 tablet:border-e tablet:border-line",
            openId && "max-tablet:hidden",
          )}
        >
          <InboxColumn
            search={search}
            selectedId={openId}
            onOpen={openChat}
            onOpenHit={(hit) =>
              void navigate({ to: "/messages", search: { chat: hit.chatId, at: hit.messageId } })
            }
          />
        </div>
        <div className={cn("flex min-w-0 flex-1", !openId && "max-tablet:hidden")}>
          {openId ? (
            <ChatPanel
              key={openId}
              chatId={openId}
              initialLink={link ?? null}
              focusMessageId={at ?? null}
              onBack={() => openChat(undefined)}
            />
          ) : (
            <EmptyChat />
          )}
        </div>
      </div>
    </div>
  );
}
