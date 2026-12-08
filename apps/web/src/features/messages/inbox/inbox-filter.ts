import type { ChatSummary } from "@cpsdesk/contracts";

export const INBOX_TABS = ["all", "clients", "team"] as const;
export type InboxTab = (typeof INBOX_TABS)[number];

const KIND_OF_TAB = { clients: "client", team: "staff" } as const;

/** The chats on this tab whose name holds the search, in the list's order. */
export function filterChats(
  chats: readonly ChatSummary[],
  tab: InboxTab,
  search: string,
): ChatSummary[] {
  const needle = search.trim().toLocaleLowerCase();
  return chats.filter(
    (chat) =>
      (tab === "all" || chat.kind === KIND_OF_TAB[tab]) &&
      chat.counterpart.name.toLocaleLowerCase().includes(needle),
  );
}
