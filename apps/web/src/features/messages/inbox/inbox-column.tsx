import { ContactList } from "./contact-list";
import { MESSAGE_SEARCH_MIN_LENGTH, type MessageSearchHit } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useSignedInUser } from "@/features/auth/use-session";
import { LoadFailure } from "@/shared/ui/load-failure";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { Segmented } from "@/shared/ui/segmented";
import { chatListQuery } from "../messages-queries";
import { MessageHits } from "../search/message-hits";
import { ChatRows } from "./chat-rows";
import { filterChats, INBOX_TABS, type InboxTab } from "./inbox-filter";

interface InboxColumnProps {
  search: string;
  selectedId: string | undefined;
  onOpen: (chatId: string) => void;
  onOpenHit: (hit: MessageSearchHit) => void;
}

/** The chat list. Staff split it into clients and team; a client has only their few chats. */
export function InboxColumn({ search, selectedId, onOpen, onOpenHit }: InboxColumnProps) {
  const { t } = useTranslation();
  const isStaff = useSignedInUser().kind === "staff";
  const [tab, setTab] = useState<InboxTab>("all");
  const chats = useQuery(chatListQuery);
  const words = search.trim();
  const searching = words.length >= MESSAGE_SEARCH_MIN_LENGTH;
  const matched = chats.data ? filterChats(chats.data.items, tab, words) : [];

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {isStaff && (
        <div className="px-3 pt-3 pb-1">
          <Segmented
            label={t("messages.tabs.label")}
            hideLabel
            value={tab}
            onChange={setTab}
            options={INBOX_TABS.map((value) => ({ value, label: t(`messages.tabs.${value}`) }))}
          />
        </div>
      )}
      <nav aria-label={t("messages.chats")} className="min-h-0 flex-1 overflow-y-auto py-1.5">
        {chats.isPending ? (
          <LoadingRows rows={5} />
        ) : chats.isError ? (
          <LoadFailure error={chats.error} />
        ) : !isStaff && !words ? (
          <ContactList chats={matched} selectedId={selectedId} onOpen={onOpen} />
        ) : (
          <>
            {(!searching || matched.length > 0) && (
              <ChatRows
                chats={matched}
                filtered={words !== "" || tab !== "all"}
                selectedId={selectedId}
                onOpen={onOpen}
              />
            )}
            {searching && (
              <MessageHits words={words} chatMatches={matched.length} onOpen={onOpenHit} />
            )}
          </>
        )}
      </nav>
    </div>
  );
}
