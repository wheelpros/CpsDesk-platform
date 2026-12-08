import { Inject, Injectable } from "@nestjs/common";
import { MESSAGE_PAGE_SIZE } from "@cpsdesk/contracts";
import {
  alias,
  and,
  chatMessages,
  chats,
  desc,
  eq,
  lt,
  sql,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import type { ChatSide } from "../access/chat-rules";
import type { ChatRow } from "../chats/chats.repository";

export type MessageRow = typeof chatMessages.$inferSelect;

export interface ThreadMessage {
  message: MessageRow;
  replyTo: { id: string; senderName: string; body: string; deleted: boolean } | null;
}

const replied = alias(chatMessages, "replied");

const MARK_KEYS = {
  a: { delivered: "aDeliveredSeq", read: "aReadSeq" },
  b: { delivered: "bDeliveredSeq", read: "bReadSeq" },
} as const;
type MarkKey = (typeof MARK_KEYS)[ChatSide][keyof (typeof MARK_KEYS)[ChatSide]];

/** Reading a chat's messages and moving its read marks. */
@Injectable()
export class ThreadRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Newest first, one more than asked for so the caller knows whether there are older ones. */
  async page(
    agencyId: string,
    chatId: string,
    before?: number,
    size = MESSAGE_PAGE_SIZE,
  ): Promise<ThreadMessage[]> {
    const rows = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({
          message: chatMessages,
          replyTo: {
            id: replied.id,
            senderName: replied.senderName,
            body: replied.body,
            deletedAt: replied.deletedAt,
          },
        })
        .from(chatMessages)
        .leftJoin(replied, eq(replied.id, chatMessages.replyToId))
        .where(
          and(eq(chatMessages.chatId, chatId), before ? lt(chatMessages.seq, before) : undefined),
        )
        .orderBy(desc(chatMessages.seq))
        .limit(size + 1),
    );
    return rows.map(({ message, replyTo }) => ({
      message,
      replyTo: replyTo && {
        id: replyTo.id,
        senderName: replyTo.senderName,
        body: replyTo.body,
        deleted: replyTo.deletedAt !== null,
      },
    }));
  }

  async message(agencyId: string, chatId: string, messageId: string): Promise<MessageRow | null> {
    const [row] = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select()
        .from(chatMessages)
        .where(and(eq(chatMessages.chatId, chatId), eq(chatMessages.id, messageId))),
    );
    return row ?? null;
  }

  /** Marks only move forward, and never past the last message. */
  async mark(
    agencyId: string,
    chatId: string,
    side: ChatSide,
    mark: { seq: number; read: boolean },
  ): Promise<ChatRow> {
    const keys = MARK_KEYS[side];
    const upTo = sql`least(${mark.seq}, ${chats.lastSeq})`;
    const forward = (key: MarkKey) => sql`greatest(${chats[key]}, ${upTo})`;
    const [row] = await withTenant(this.db, agencyId, (tx) =>
      tx
        .update(chats)
        .set({
          [keys.delivered]: forward(keys.delivered),
          ...(mark.read && { [keys.read]: forward(keys.read) }),
        })
        .where(eq(chats.id, chatId))
        .returning(),
    );
    return row!;
  }
}
