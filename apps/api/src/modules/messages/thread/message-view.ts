import {
  MESSAGE_EDIT_WINDOW_MINUTES,
  messagePreview,
  type Message,
  type MessageLink,
  type MessageLinkCard,
} from "@cpsdesk/contracts";
import { canWrite, otherSide, sideOf, type ChatSide } from "../access/chat-rules";
import type { MessagingViewer } from "../access/messaging-viewer";
import { marksOf, senderSideOf, statusOf, type SideMarks } from "../chats/chat-marks";
import type { ChatRecord, ChatRow } from "../chats/chats.repository";
import type { MessageRow, ThreadMessage } from "./thread.repository";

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

/** The chat as it stands for one of its parties. */
export function threadContextOf(record: ChatRecord, viewer: MessagingViewer): ThreadContext {
  const side = sideOf(record.parties, viewer)!;
  return {
    chat: record.chat,
    viewer,
    side,
    theirs: marksOf(record.chat, otherSide(side)),
    writable: canWrite(record.parties, viewer),
    now: new Date(),
  };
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

/** What a stored message points at; a deleted one points at nothing. */
export function linkOf(message: MessageRow): MessageLink | null {
  if (message.deletedAt || !message.linkType || !message.linkId) return null;
  return { type: message.linkType, id: message.linkId };
}

export function messageOf(
  item: ThreadMessage,
  context: ThreadContext,
  link: MessageLinkCard | null,
): Message {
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
      preview: replyTo.deleted ? "" : messagePreview(replyTo.body),
      deleted: replyTo.deleted,
    },
    link,
    status: mine ? statusOf(message.seq, context.theirs) : null,
    changeableUntil: changeableUntil(item, context),
    clientRef: mine ? message.clientRef : null,
  };
}
