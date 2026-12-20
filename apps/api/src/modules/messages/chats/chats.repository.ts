import { Inject, Injectable } from "@nestjs/common";
import { and, chats, eq, or, withTenant, type Db, type SQL } from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import type { MessagingViewer } from "../access/messaging-viewer";
import type { ChatParties } from "../access/chat-rules";
import { records } from "./chat-records.repository";

export type ChatRow = typeof chats.$inferSelect;

export interface ChatRecord {
  chat: ChatRow;
  parties: ChatParties;
  last: { senderUserId: string; body: string; deleted: boolean; createdAt: Date } | null;
  mutedUntil: Date | null;
}

/** Where a new chat goes: two staff members, or a staff member and a client member. */
export type ChatKey =
  | { kind: "staff"; userIds: [string, string] }
  | { kind: "client"; staffUserId: string; clientAccountId: string; clientUserId: string };

@Injectable()
export class ChatsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Every chat the viewer is a party to; the rules decide which they may see. */
  async involving(agencyId: string, viewer: MessagingViewer): Promise<ChatRecord[]> {
    const where =
      viewer.kind === "client"
        ? and(eq(chats.clientAccountId, viewer.clientAccountId), eq(chats.clientUserId, viewer.id))
        : or(eq(chats.staffUserId, viewer.id), eq(chats.peerUserId, viewer.id));
    return withTenant(this.db, agencyId, (tx) => records(tx, viewer.id, where));
  }

  async find(agencyId: string, viewerId: string, chatId: string): Promise<ChatRecord | null> {
    const [record] = await withTenant(this.db, agencyId, (tx) =>
      records(tx, viewerId, eq(chats.id, chatId)),
    );
    return record ?? null;
  }

  /** The chat for this key, if it has been made. */
  async byKey(agencyId: string, viewerId: string, key: ChatKey): Promise<ChatRecord | null> {
    const [record] = await withTenant(this.db, agencyId, (tx) =>
      records(tx, viewerId, sameChat(valuesOf(agencyId, key))),
    );
    return record ?? null;
  }

  /** The chat for this key, made the first time it's asked for. */
  async findOrCreate(agencyId: string, viewerId: string, key: ChatKey): Promise<ChatRecord> {
    return withTenant(this.db, agencyId, async (tx) => {
      const values = valuesOf(agencyId, key);
      await tx.insert(chats).values(values).onConflictDoNothing();
      const [record] = await records(tx, viewerId, sameChat(values));
      return record!;
    });
  }
}

function valuesOf(agencyId: string, key: ChatKey): typeof chats.$inferInsert {
  if (key.kind === "client") return { agencyId, ...key };
  const [low, high] = [...key.userIds].sort();
  return { agencyId, kind: "staff", staffUserId: low!, peerUserId: high! };
}

export function sameChat(values: typeof chats.$inferInsert): SQL | undefined {
  return and(
    eq(chats.agencyId, values.agencyId),
    eq(chats.kind, values.kind),
    eq(chats.staffUserId, values.staffUserId),
    values.peerUserId ? eq(chats.peerUserId, values.peerUserId) : undefined,
    values.kind === "client" ? eq(chats.clientAccountId, values.clientAccountId!) : undefined,
    values.kind === "client" ? eq(chats.clientUserId, values.clientUserId!) : undefined,
  );
}
