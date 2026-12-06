import type { LinkOption, Message } from "@cpsdesk/contracts";
import { createKeyedStore } from "./keyed-store";

/** A message on its way from this browser, shown at the bottom until the server has it. */
export interface OutgoingMessage {
  /** Sent with every try, so a retry of a send that did land is not a second message. */
  clientRef: string;
  chatId: string;
  body: string;
  replyTo: Message | null;
  link: LinkOption | null;
  createdAt: string;
  failed: boolean;
}

const NONE: readonly OutgoingMessage[] = [];
const outbox = createKeyedStore<readonly OutgoingMessage[]>(NONE);

function update(chatId: string, change: (items: readonly OutgoingMessage[]) => OutgoingMessage[]) {
  const next = change(outbox.get(chatId));
  if (next.length) outbox.set(chatId, next);
  else outbox.remove(chatId);
}

export function queue(message: OutgoingMessage): void {
  update(message.chatId, (items) => [...items, message]);
}

export function setFailed(chatId: string, clientRef: string, failed: boolean): void {
  update(chatId, (items) =>
    items.map((item) => (item.clientRef === clientRef ? { ...item, failed } : item)),
  );
}

export function settle(chatId: string, clientRef: string): void {
  update(chatId, (items) => items.filter((item) => item.clientRef !== clientRef));
}

export const useOutbox = (chatId: string) => outbox.use(chatId);

/** Sends the chat doesn't show yet: its live copy can arrive before the send's own reply. */
export function stillOnTheWay(
  items: readonly OutgoingMessage[],
  messages: readonly Message[],
): readonly OutgoingMessage[] {
  const arrived = new Set(messages.map((message) => message.clientRef));
  return items.filter((item) => !arrived.has(item.clientRef));
}
