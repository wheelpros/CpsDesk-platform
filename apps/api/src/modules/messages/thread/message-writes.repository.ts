import { Inject, Injectable } from "@nestjs/common";
import type { MessageLink } from "@cpsdesk/contracts";
import {
  and,
  chatMessages,
  chats,
  eq,
  gt,
  isNull,
  sql,
  withTenant,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import type { ChatSide } from "../access/chat-rules";
import type { MessageRow } from "./thread.repository";

export interface NewMessage {
  chatId: string;
  side: ChatSide;
  sender: { id: string; name: string };
  body: string;
  replyToId: string | null;
  link: MessageLink | null;
  clientRef: string;
}

export type SendOutcome =
  | { kind: "sent"; message: MessageRow }
  | { kind: "repeat"; message: MessageRow }
  | { kind: "detached" }
  | { kind: "bad_reply" };

/** A sender's own change, allowed while the message is younger than the window. */
export interface OwnChange {
  chatId: string;
  messageId: string;
  senderId: string;
  windowMinutes: number;
}

@Injectable()
export class MessageWritesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /**
   * Numbers the message under a lock on the chat row, so two sends can't take
   * the same number, and moves the sender's own marks up to it.
   */
  async send(agencyId: string, input: NewMessage): Promise<SendOutcome> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [chat] = await tx.select().from(chats).where(eq(chats.id, input.chatId)).for("update");
      if (!chat || (chat.kind === "client" && !chat.clientUserId)) return { kind: "detached" };
      const repeat = await sentBefore(tx, input);
      if (repeat) return { kind: "repeat", message: repeat };
      if (input.replyToId && !(await inChat(tx, input.chatId, input.replyToId))) {
        return { kind: "bad_reply" };
      }
      const seq = chat.lastSeq + 1;
      const [message] = await tx
        .insert(chatMessages)
        .values({
          agencyId,
          chatId: input.chatId,
          seq,
          senderUserId: input.sender.id,
          senderName: input.sender.name,
          body: input.body,
          replyToId: input.replyToId,
          linkType: input.link?.type ?? null,
          linkId: input.link?.id ?? null,
          clientRef: input.clientRef,
        })
        .returning();
      const own =
        input.side === "a"
          ? { aDeliveredSeq: seq, aReadSeq: seq }
          : { bDeliveredSeq: seq, bReadSeq: seq };
      await tx
        .update(chats)
        .set({ lastSeq: seq, lastMessageAt: message!.createdAt, ...own })
        .where(eq(chats.id, input.chatId));
      return { kind: "sent", message: message! };
    });
  }

  /** Null when the message isn't the sender's, is deleted, or is too old to change. */
  async edit(agencyId: string, change: OwnChange, body: string): Promise<MessageRow | null> {
    return this.change(agencyId, change, { body, editedAt: new Date() });
  }

  /** Blanks the message and keeps its row, so replies to it read "deleted". */
  async delete(agencyId: string, change: OwnChange): Promise<MessageRow | null> {
    return this.change(agencyId, change, { body: "", deletedAt: new Date() });
  }

  private async change(
    agencyId: string,
    change: OwnChange,
    values: Pick<Partial<MessageRow>, "body" | "editedAt" | "deletedAt">,
  ): Promise<MessageRow | null> {
    const [row] = await withTenant(this.db, agencyId, (tx) =>
      tx
        .update(chatMessages)
        .set(values)
        .where(
          and(
            eq(chatMessages.chatId, change.chatId),
            eq(chatMessages.id, change.messageId),
            eq(chatMessages.senderUserId, change.senderId),
            isNull(chatMessages.deletedAt),
            gt(chatMessages.createdAt, sql`now() - make_interval(mins => ${change.windowMinutes})`),
          ),
        )
        .returning(),
    );
    return row ?? null;
  }
}

async function sentBefore(tx: TenantTx, input: NewMessage): Promise<MessageRow | null> {
  const [row] = await tx
    .select()
    .from(chatMessages)
    .where(
      and(
        eq(chatMessages.chatId, input.chatId),
        eq(chatMessages.senderUserId, input.sender.id),
        eq(chatMessages.clientRef, input.clientRef),
      ),
    );
  return row ?? null;
}

async function inChat(tx: TenantTx, chatId: string, messageId: string): Promise<boolean> {
  const [row] = await tx
    .select({ id: chatMessages.id })
    .from(chatMessages)
    .where(and(eq(chatMessages.chatId, chatId), eq(chatMessages.id, messageId)));
  return row !== undefined;
}
