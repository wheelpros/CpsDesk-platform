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

export type WorkStatus = "todo" | "in_progress" | "done";

/** Someone the post should have, and the progress the author set for them, if any. */
export interface WantedTeammate {
  userId: string;
  status?: WorkStatus;
}

export interface PostTeammateRow {
  id: string;
  name: string;
  role: string | null;
  active: boolean;
  photoSha256: string | null;
  workNote: string | null;
  status: WorkStatus;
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

/**
 * Makes the post's people exactly these. Those who stay keep their note, and
 * their progress unless the author set a new one.
 */
export async function syncTeammates(
  tx: TenantTx,
  agencyId: string,
  postId: string,
  wanted: readonly WantedTeammate[],
  actor: Actor,
) {
  const rows = await tx
    .select({ id: contentTeammates.userId, status: contentTeammates.status })
    .from(contentTeammates)
    .where(eq(contentTeammates.postId, postId));
  const current = new Map(rows.map((row) => [row.id, row.status]));
  const wantedIds = wanted.map((mate) => mate.userId);
  const leaving = [...current.keys()].filter((id) => !wantedIds.includes(id));
  const joining = wanted.filter((mate) => !current.has(mate.userId));
  const moved = wanted.filter(
    (mate) => current.has(mate.userId) && mate.status && mate.status !== current.get(mate.userId),
  );
  if (leaving.length) {
    await tx
      .delete(contentTeammates)
      .where(and(eq(contentTeammates.postId, postId), inArray(contentTeammates.userId, leaving)));
  }
  if (joining.length) {
    await tx
      .insert(contentTeammates)
      .values(
        joining.map((mate) => ({
          agencyId,
          postId,
          userId: mate.userId,
          status: mate.status ?? "todo",
        })),
      )
      .onConflictDoNothing();
  }
  for (const mate of moved) {
    await tx
      .update(contentTeammates)
      .set({ status: mate.status })
      .where(and(eq(contentTeammates.postId, postId), eq(contentTeammates.userId, mate.userId)));
  }
  if (leaving.length || joining.length || moved.length) {
    await recordAudit(tx, agencyId, actor, {
      action: "content.team_changed",
      targetType: "content_post",
      targetId: postId,
      after: {
        added: joining.map((mate) => mate.userId),
        removed: leaving,
        progress: moved.map((mate) => ({ userId: mate.userId, status: mate.status })),
      },
    });
  }
}
