import {
  and,
  asc,
  contentTeammates,
  eq,
  inArray,
  recordAudit,
  sql,
  userPhotos,
  users,
  type Actor,
  type TenantTx,
} from "@cpsdesk/db";

/* A post's people, read and changed in the caller's agency transaction. */

export interface PostTeammateRow {
  id: string;
  name: string;
  role: string | null;
  active: boolean;
  photoSha256: string | null;
  workNote: string | null;
  status: "todo" | "in_progress" | "done";
}

export async function teammatesOf(tx: TenantTx, postId: string): Promise<PostTeammateRow[]> {
  return tx
    .select({
      id: users.id,
      name: users.name,
      role: users.role,
      active: sql<boolean>`${users.status} = 'active'`,
      photoSha256: userPhotos.sha256,
      workNote: contentTeammates.workNote,
      status: contentTeammates.status,
    })
    .from(contentTeammates)
    .innerJoin(users, eq(users.id, contentTeammates.userId))
    .leftJoin(userPhotos, eq(userPhotos.userId, users.id))
    .where(eq(contentTeammates.postId, postId))
    .orderBy(asc(contentTeammates.addedAt), asc(users.name));
}

/** Makes the post's people exactly these, keeping what those who stay have written and done. */
export async function syncTeammates(
  tx: TenantTx,
  agencyId: string,
  postId: string,
  wanted: readonly string[],
  actor: Actor,
) {
  const current = (
    await tx
      .select({ id: contentTeammates.userId })
      .from(contentTeammates)
      .where(eq(contentTeammates.postId, postId))
  ).map((row) => row.id);
  const leaving = current.filter((id) => !wanted.includes(id));
  const joining = wanted.filter((id) => !current.includes(id));
  if (leaving.length) {
    await tx
      .delete(contentTeammates)
      .where(and(eq(contentTeammates.postId, postId), inArray(contentTeammates.userId, leaving)));
  }
  if (joining.length) {
    await tx
      .insert(contentTeammates)
      .values(joining.map((userId) => ({ agencyId, postId, userId })))
      .onConflictDoNothing();
  }
  if (leaving.length || joining.length) {
    await recordAudit(tx, agencyId, actor, {
      action: "content.team_changed",
      targetType: "content_post",
      targetId: postId,
      after: { added: joining, removed: leaving },
    });
  }
}
