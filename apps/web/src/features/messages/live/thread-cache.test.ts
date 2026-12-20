import type { ChatPage, Message } from "@cpsdesk/contracts";
import { describe, expect, it } from "vitest";
import {
  messagesOf,
  withMessage,
  withPresence,
  withTheirMarks,
  type ThreadData,
} from "./thread-cache";

const message = (seq: number, extra: Partial<Message> = {}): Message => ({
  id: `00000000-0000-4000-8000-${String(seq).padStart(12, "0")}`,
  chatId: "00000000-0000-4000-8000-000000000000",
  seq,
  sender: { id: "00000000-0000-4000-8000-0000000000aa", name: "Sara", mine: false },
  body: `Message ${seq}`,
  createdAt: "2026-12-05T10:00:00.000Z",
  editedAt: null,
  deleted: false,
  replyTo: null,
  link: null,
  status: null,
  changeableUntil: null,
  clientRef: null,
  ...extra,
});

const page = (items: Message[], extra: Partial<ChatPage> = {}) =>
  ({
    items,
    before: null,
    theirs: { delivered: 0, read: 0 },
    presence: { userId: "00000000-0000-4000-8000-0000000000aa", online: false, lastSeenAt: null },
    ...extra,
  }) as ChatPage;

const thread = (...pages: ChatPage[]): ThreadData => ({
  pages,
  pageParams: pages.map((_, i) => (i === 0 ? undefined : i)),
});

describe("withMessage", () => {
  it("adds a new message to the newest page in order", () => {
    const data = withMessage(thread(page([message(3)]), page([message(1)])), message(4));
    expect(messagesOf(data).map((m) => m.seq)).toEqual([1, 3, 4]);
  });

  it("replaces a changed message wherever it is, and refreshes replies quoting it", () => {
    const quoted = message(1);
    const reply = message(2, {
      replyTo: { id: quoted.id, senderName: "Sara", preview: "Message 1", deleted: false },
    });
    const gone = { ...quoted, body: "", deleted: true };
    const data = withMessage(thread(page([reply]), page([quoted])), gone);
    const [first, second] = messagesOf(data);
    expect(first).toEqual(gone);
    expect(second!.replyTo).toMatchObject({ preview: "", deleted: true });
  });
});

describe("withTheirMarks", () => {
  it("only moves forward", () => {
    const data = thread(page([], { theirs: { delivered: 5, read: 3 } }));
    expect(withTheirMarks(data, { delivered: 4, read: 4 }).pages[0]!.theirs).toEqual({
      delivered: 5,
      read: 4,
    });
  });
});

describe("withPresence", () => {
  it("follows the person on the other side and ignores anyone else", () => {
    const data = thread(page([]));
    const seen = { online: true, lastSeenAt: null };
    const other = withPresence(data, { userId: "00000000-0000-4000-8000-0000000000bb", ...seen });
    expect(other.pages[0]!.presence!.online).toBe(false);
    const theirs = withPresence(data, { userId: "00000000-0000-4000-8000-0000000000aa", ...seen });
    expect(theirs.pages[0]!.presence!.online).toBe(true);
  });
});

it("preserves the member when another person from the same company comes online", () => {
  const chat = {
    id: "a",
    counterpart: {
      userId: "teammate",
      name: "Nora",
      clientRole: "teammate",
      company: { id: "client", name: "Northwind" },
    },
  } as ChatPage["chat"];
  const data = thread(
    page([], { chat, presence: { userId: "teammate", online: false, lastSeenAt: null } }),
  );
  const next = withPresence(withMessage(data, message(1)), {
    userId: "owner",
    online: true,
    lastSeenAt: null,
  });
  expect(next.pages[0]!.chat.counterpart).toEqual(chat.counterpart);
  expect(next.pages[0]!.presence?.online).toBe(false);
});
