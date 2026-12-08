import { messagePreview, type ChatCounterpart, type ChatSummary } from "@cpsdesk/contracts";
import { photoUrlOf } from "../../photos/photo-url";
import type { MessagingViewer } from "../access/messaging-viewer";
import { marksOf, senderSideOf, statusOf } from "./chat-marks";
import {
  counterpartOf,
  isReadOnly,
  otherSide,
  sideOf,
  type ChatParties,
} from "../access/chat-rules";
import type { ChatRecord } from "./chats.repository";

export function counterpartFor(parties: ChatParties, viewer: MessagingViewer): ChatCounterpart {
  const { photoSha256, ...counterpart } = counterpartOf(parties, viewer);
  return {
    ...counterpart,
    photoUrl: counterpart.userId ? photoUrlOf(counterpart.userId, photoSha256) : null,
  };
}

/** A chat as the list shows it to this viewer, who must be one of its parties. */
export function summaryOf(record: ChatRecord, viewer: MessagingViewer): ChatSummary {
  const { chat, parties, last } = record;
  const side = sideOf(parties, viewer)!;
  const mine = last !== null && senderSideOf(chat, last.senderUserId) === side;
  return {
    id: chat.id,
    kind: chat.kind,
    counterpart: counterpartFor(parties, viewer),
    readOnly: isReadOnly(parties),
    lastMessage: last && {
      preview: last.deleted ? "" : messagePreview(last.body),
      at: last.createdAt.toISOString(),
      mine,
      deleted: last.deleted,
      status: mine ? statusOf(chat.lastSeq, marksOf(chat, otherSide(side))) : null,
    },
    unread: chat.lastSeq - marksOf(chat, side).read,
    mutedUntil: record.mutedUntil?.toISOString() ?? null,
  };
}
