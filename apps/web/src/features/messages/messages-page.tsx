import { useReconnecting } from "@/shared/live/live-stream";
import type { MessageSearchHit } from "@cpsdesk/contracts";
import { useSignedInUser } from "@/features/auth/use-session";
import { getRouteApi, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { PageHeader } from "@/shared/ui/page-header";
import { SearchBox } from "./search/search-box";
import { InboxColumn } from "./inbox/inbox-column";
import { NewChatDialog } from "./new-chat/new-chat-dialog";
import { NotificationSettings } from "./settings/notification-settings";
import { ChatPanel } from "./thread/chat-panel";
import { EmptyChat } from "./thread/empty-chat";

const route = getRouteApi("/app/messages");

/**
 * Messages, as an inbox with details: the chat list, the open chat and who
 * it is with. On a phone the list and the chat take turns.
 */
export function MessagesPage() {
  const reconnecting = useReconnecting();
  const isStaff = useSignedInUser().kind === "staff";
  const { t } = useTranslation();
  const { chat: openId, at, link } = route.useSearch();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  useEffect(() => {
    if (link) void navigate({ to: "/messages", search: { chat: openId, at }, replace: true });
  }, [link, openId, at, navigate]);

  const openChat = (chatId: string | undefined) =>
    void navigate({ to: "/messages", search: { chat: chatId } });

  const openHit = (hit: MessageSearchHit) =>
    void navigate({ to: "/messages", search: { chat: hit.chatId, at: hit.messageId } });
  return (
    <div
      className={cn(
        "-mx-4 -my-5 flex h-[calc(100dvh-3.625rem)] flex-col",
        "tablet:m-0 tablet:h-[calc(100dvh-3rem)] wide:h-[calc(100dvh-4.375rem)]",
      )}
    >
      {reconnecting && (
        <p role="status" className="bg-warn-soft px-4 py-2 text-center text-sm text-warn">
          {t("messages.reconnecting")}
        </p>
      )}
      <PageHeader
        title={t("messages.title")}
        actions={
          <>
            <NotificationSettings />
            {isStaff && <NewChatDialog onOpen={openChat} onOpenHit={openHit} />}
          </>
        }
        actionsClassName="shrink-0 flex-nowrap items-center"
        className={cn(
          "mb-4 flex-nowrap max-tablet:gap-3 max-tablet:px-4 max-tablet:pt-4",
          openId && "max-tablet:hidden",
        )}
      />
      <div
        className={cn(
          "flex min-h-0 flex-1 border-t border-line bg-surface",
          "tablet:overflow-hidden tablet:rounded-panel tablet:border",
        )}
      >
        <div
          className={cn(
            "flex w-full flex-col tablet:w-82.5 tablet:shrink-0 tablet:border-e tablet:border-line",
            openId && "max-tablet:hidden",
          )}
        >
          <SearchBox value={search} onChange={setSearch} className="px-3 pt-3" />
          <InboxColumn search={search} selectedId={openId} onOpen={openChat} onOpenHit={openHit} />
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
