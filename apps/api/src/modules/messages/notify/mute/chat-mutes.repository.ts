import { Inject, Injectable } from "@nestjs/common";
import { and, chatMutes, eq, gt, sql, withTenant, type Db } from "@cpsdesk/db";
import { DB } from "../../../../core/database/database.module";

type MuteKey = { chatId: string; userId: string };

@Injectable()
export class ChatMutesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Mutes the chat for this person until then; null unmutes it. */
  async set(agencyId: string, key: MuteKey, until: Date | null): Promise<void> {
    await withTenant(this.db, agencyId, async (tx) => {
      if (!until) {
        await tx
          .delete(chatMutes)
          .where(and(eq(chatMutes.chatId, key.chatId), eq(chatMutes.userId, key.userId)));
        return;
      }
      await tx
        .insert(chatMutes)
        .values({ agencyId, ...key, mutedUntil: until })
        .onConflictDoUpdate({
          target: [chatMutes.agencyId, chatMutes.chatId, chatMutes.userId],
          set: { mutedUntil: until },
        });
    });
  }

  /** Who has this chat muted right now. */
  async mutedIn(agencyId: string, chatId: string): Promise<Set<string>> {
    const rows = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ userId: chatMutes.userId })
        .from(chatMutes)
        .where(and(eq(chatMutes.chatId, chatId), gt(chatMutes.mutedUntil, sql`now()`))),
    );
    return new Set(rows.map((row) => row.userId));
  }
}
