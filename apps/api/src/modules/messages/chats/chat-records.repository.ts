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
  sql,
  userPhotos,
  users,
  type SQL,
  type TenantTx,
} from "@cpsdesk/db";
import { joinedSql } from "../../../core/auth/joined";
import { managerIdOf } from "../access/chat-parties.repository";
import type { ChatPerson } from "../access/chat-rules";
import type { ChatRecord } from "./chats.repository";

const member = alias(users, "member");
const memberPhoto = alias(userPhotos, "member_photo");
const peer = alias(users, "peer");
const staffPhoto = alias(userPhotos, "staff_photo");
const peerPhoto = alias(userPhotos, "peer_photo");
const last = alias(chatMessages, "last_message");

/**
 * Chats with both sides, the last message and the viewer's mute, newest first.
 * Runs inside the caller's withTenant transaction.
 */
export async function records(
  tx: TenantTx,
  viewerId: string,
  where: SQL | undefined,
): Promise<ChatRecord[]> {
  const rows = await tx
    .select({
      chat: chats,
      staff: { id: users.id, name: users.name, role: users.role, status: users.status },
      member: {
        id: member.id,
        name: member.name,
        role: member.role,
        status: member.status,
        jobTitle: member.jobTitle,
      },
      joined: joinedSql(member),
      ownerId: clientAccounts.ownerUserId,
      memberPhoto: memberPhoto.sha256,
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
    .leftJoin(
      member,
      and(
        eq(member.id, chats.clientUserId),
        eq(member.clientAccountId, chats.clientAccountId),
        eq(member.agencyId, chats.agencyId),
      ),
    )
    .leftJoin(memberPhoto, eq(memberPhoto.userId, member.id))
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
      client: row.client && {
        ...row.client,
        member: row.member
          ? {
              ...personOf(row.member, row.memberPhoto),
              active: row.joined && row.member.status === "active",
              isOwner: row.ownerId === row.member.id,
              jobTitle: row.member.jobTitle,
            }
          : null,
      },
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
  user: { id: string; name: string; role: ChatPerson["role"]; status: string },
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
