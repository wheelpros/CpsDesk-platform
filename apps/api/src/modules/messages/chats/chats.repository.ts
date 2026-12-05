import { Inject, Injectable } from "@nestjs/common";
import {
  alias,
  and,
  chatMessages,
  chatMutes,
  chats,
  clientAccounts,
  desc,
  eq,
  gt,
  or,
  sql,
  userPhotos,
  users,
  withTenant,
  type Db,
  type SQL,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import type { MessagingViewer } from "../access/messaging-viewer";
import { managerIdOf } from "../access/chat-parties.repository";
import type { ChatParties, ChatPerson } from "../access/chat-rules";

export type ChatRow = typeof chats.$inferSelect;

export interface ChatRecord {
  chat: ChatRow;
  parties: ChatParties;
  last: { senderUserId: string; body: string; deleted: boolean; createdAt: Date } | null;
  mutedUntil: Date | null;
}

/** Where a new chat goes: two staff members, or a staff member and a client company. */
export type ChatKey =
  | { kind: "staff"; userIds: [string, string] }
  | { kind: "client"; staffUserId: string; clientAccountId: string };

const peer = alias(users, "peer");
const staffPhoto = alias(userPhotos, "staff_photo");
const peerPhoto = alias(userPhotos, "peer_photo");
const last = alias(chatMessages, "last_message");

@Injectable()
export class ChatsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Every chat the viewer is a party to; the rules decide which they may see. */
  async involving(agencyId: string, viewer: MessagingViewer): Promise<ChatRecord[]> {
    const where =
      viewer.kind === "client"
        ? eq(chats.clientAccountId, viewer.clientAccountId)
        : or(eq(chats.staffUserId, viewer.id), eq(chats.peerUserId, viewer.id));
    return withTenant(this.db, agencyId, (tx) => records(tx, viewer.id, where));
  }

  async find(agencyId: string, viewerId: string, chatId: string): Promise<ChatRecord | null> {
    const [record] = await withTenant(this.db, agencyId, (tx) =>
      records(tx, viewerId, eq(chats.id, chatId)),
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

function sameChat(values: typeof chats.$inferInsert): SQL | undefined {
  return and(
    eq(chats.kind, values.kind),
    eq(chats.staffUserId, values.staffUserId),
    values.peerUserId ? eq(chats.peerUserId, values.peerUserId) : undefined,
    values.clientAccountId ? eq(chats.clientAccountId, values.clientAccountId) : undefined,
  );
}

async function records(
  tx: TenantTx,
  viewerId: string,
  where: SQL | undefined,
): Promise<ChatRecord[]> {
  const rows = await tx
    .select({
      chat: chats,
      staff: users,
      staffPhoto: staffPhoto.sha256,
      peer: { id: peer.id, name: peer.name, role: peer.role, status: peer.status },
      peerPhoto: peerPhoto.sha256,
      client: { id: clientAccounts.id, name: clientAccounts.name },
      managerId: managerIdOf(chats, chats.clientAccountId),
      last: {
        senderUserId: last.senderUserId,
        body: last.body,
        deletedAt: last.deletedAt,
        createdAt: last.createdAt,
      },
      mutedUntil: chatMutes.mutedUntil,
    })
    .from(chats)
    .innerJoin(users, eq(users.id, chats.staffUserId))
    .leftJoin(staffPhoto, eq(staffPhoto.userId, chats.staffUserId))
    .leftJoin(peer, eq(peer.id, chats.peerUserId))
    .leftJoin(peerPhoto, eq(peerPhoto.userId, chats.peerUserId))
    .leftJoin(clientAccounts, eq(clientAccounts.id, chats.clientAccountId))
    .leftJoin(last, and(eq(last.chatId, chats.id), eq(last.seq, chats.lastSeq)))
    .leftJoin(
      chatMutes,
      and(
        eq(chatMutes.chatId, chats.id),
        eq(chatMutes.userId, viewerId),
        gt(chatMutes.mutedUntil, sql`now()`),
      ),
    )
    .where(where)
    .orderBy(desc(sql`coalesce(${chats.lastMessageAt}, ${chats.createdAt})`));
  return rows.map((row) => ({
    chat: row.chat,
    parties: {
      kind: row.chat.kind,
      staff: personOf(row.staff, row.staffPhoto),
      peer: row.peer ? personOf(row.peer, row.peerPhoto) : null,
      client: row.client,
      managerId: row.managerId,
    },
    last: row.last && {
      senderUserId: row.last.senderUserId,
      body: row.last.body,
      deleted: row.last.deletedAt !== null,
      createdAt: row.last.createdAt,
    },
    mutedUntil: row.mutedUntil,
  }));
}

function personOf(
  user: { id: string; name: string; role: string | null; status: string },
  photoSha256: string | null,
): ChatPerson {
  return {
    id: user.id,
    name: user.name,
    role: user.role,
    active: user.status === "active",
    photoSha256,
  };
}
