import { Inject, Injectable } from "@nestjs/common";
import { MESSAGE_SEARCH_LIMIT } from "@cpsdesk/contracts";
import { and, chatMessages, desc, ilike, inArray, isNull, withTenant, type Db } from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { containsPattern } from "../../../core/http/paging";

export type FoundMessage = Pick<
  typeof chatMessages.$inferSelect,
  "id" | "chatId" | "seq" | "senderName" | "body" | "createdAt"
>;

@Injectable()
export class MessageSearchRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Messages in these chats whose text contains the words, newest first; deleted ones never. */
  async find(agencyId: string, chatIds: string[], words: string): Promise<FoundMessage[]> {
    if (!chatIds.length) return [];
    return withTenant(this.db, agencyId, (tx) =>
      tx
        .select({
          id: chatMessages.id,
          chatId: chatMessages.chatId,
          seq: chatMessages.seq,
          senderName: chatMessages.senderName,
          body: chatMessages.body,
          createdAt: chatMessages.createdAt,
        })
        .from(chatMessages)
        .where(
          and(
            inArray(chatMessages.chatId, chatIds),
            isNull(chatMessages.deletedAt),
            ilike(chatMessages.body, containsPattern(words)),
          ),
        )
        .orderBy(desc(chatMessages.createdAt))
        .limit(MESSAGE_SEARCH_LIMIT),
    );
  }
}
