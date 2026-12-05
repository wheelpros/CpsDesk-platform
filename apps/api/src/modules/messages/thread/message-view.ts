import { MESSAGE_EDIT_WINDOW_MINUTES, type Message } from "@cpsdesk/contracts";
import type { MessagingViewer } from "../access/messaging-viewer";
import type { ChatSide } from "../access/chat-rules";
import { senderSideOf, statusOf, type SideMarks } from "../chats/chat-marks";
import { previewOf } from "../chats/chat-summary";
import type { ChatRow } from "../chats/chats.repository";
import type { ThreadMessage } from "./thread.repository";

const WINDOW_MS = MESSAGE_EDIT_WINDOW_MINUTES * 60_000;

/** How the chat stands for the person reading it. */
export interface ThreadContext {
  chat: ChatRow;
  viewer: MessagingViewer;
  side: ChatSide;
  theirs: SideMarks;
  writable: boolean;
  now: Date;
}

/** Only the person who wrote it may change it, and only for a few minutes. */
function changeableUntil(item: ThreadMessage, context: ThreadContext): string | null {
  const { message } = item;
  if (!context.writable || message.deletedAt || message.senderUserId !== context.viewer.id) {
    return null;
  }
  const until = message.createdAt.getTime() + WINDOW_MS;
  return until > context.now.getTime() ? new Date(until).toISOString() : null;
}

export function messageOf(item: ThreadMessage, context: ThreadContext): Message {
  const { message, replyTo } = item;
  const mine = senderSideOf(context.chat, message.senderUserId) === context.side;
  return {
    id: message.id,
    chatId: message.chatId,
    seq: message.seq,
    sender: { id: message.senderUserId, name: message.senderName, mine },
    body: message.deletedAt ? "" : message.body,
    createdAt: message.createdAt.toISOString(),
    editedAt: message.editedAt?.toISOString() ?? null,
    deleted: message.deletedAt !== null,
    replyTo: replyTo && {
      id: replyTo.id,
      senderName: replyTo.senderName,
      preview: replyTo.deleted ? "" : previewOf(replyTo.body),
      deleted: replyTo.deleted,
    },
    link: null,
    status: mine ? statusOf(message.seq, context.theirs) : null,
    changeableUntil: changeableUntil(item, context),
  };
}
