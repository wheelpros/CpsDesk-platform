import { messagePreview, type ChatPage, type Message } from "@cpsdesk/contracts";
import type { InfiniteData } from "@tanstack/react-query";

/** A chat's cached pages: the newest first, each next one further back. */
export type ThreadData = InfiniteData<ChatPage>;

type Theirs = ChatPage["theirs"];
type Presence = NonNullable<ChatPage["presence"]>;

function withNewest(data: ThreadData, change: (page: ChatPage) => ChatPage): ThreadData {
  const [newest, ...older] = data.pages;
  return newest ? { ...data, pages: [change(newest), ...older] } : data;
}

/** A reply shows the quoted message as it is now: edited, or gone. */
function requote(item: Message, changed: Message): Message {
  if (item.replyTo?.id !== changed.id) return item;
  const preview = changed.deleted ? "" : messagePreview(changed.body);
  return { ...item, replyTo: { ...item.replyTo, preview, deleted: changed.deleted } };
}

/** A new message joins the newest page; a changed one replaces itself and its quotes. */
export function withMessage(data: ThreadData, message: Message): ThreadData {
  const known = data.pages.some((page) => page.items.some((item) => item.id === message.id));
  if (!known) {
    return withNewest(data, (page) => ({
      ...page,
      items: [...page.items, message].sort((a, b) => a.seq - b.seq),
    }));
  }
  return {
    ...data,
    pages: data.pages.map((page) => ({
      ...page,
      items: page.items.map((item) => (item.id === message.id ? message : requote(item, message))),
    })),
  };
}

/** How far the other side has received and read; marks only move forward. */
export function withTheirMarks(data: ThreadData, marks: Theirs): ThreadData {
  return withNewest(data, (page) => ({
    ...page,
    theirs: {
      delivered: Math.max(page.theirs.delivered, marks.delivered),
      read: Math.max(page.theirs.read, marks.read),
    },
  }));
}

export function withPresence(data: ThreadData, presence: Presence): ThreadData {
  return withNewest(data, (page) =>
    page.presence?.userId === presence.userId ? { ...page, presence } : page,
  );
}

/** Every message loaded so far, oldest first. */
export const messagesOf = (data: ThreadData): Message[] =>
  [...data.pages].reverse().flatMap((page) => page.items);
