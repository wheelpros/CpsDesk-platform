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

export interface WantedTeammate {
  userId: string;
  assignmentNote?: string;
  requireEstimate?: boolean;
}

export interface PostTeammateRow {
  id: string;
  name: string;
  role: string | null;
  active: boolean;
  photoSha256: string | null;
  assignmentNote: string | null;
  requireEstimate: boolean;
  estimateMinutes: number | null;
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
      assignmentNote: contentTeammates.assignmentNote,
      requireEstimate: contentTeammates.requireEstimate,
      estimateMinutes: contentTeammates.estimateMinutes,
      workNote: contentTeammates.workNote,
      status: contentTeammates.status,
    })
    .from(contentTeammates)
    .innerJoin(users, eq(users.id, contentTeammates.userId))
    .leftJoin(userPhotos, eq(userPhotos.userId, users.id))
    .where(eq(contentTeammates.postId, postId))
    .orderBy(asc(contentTeammates.addedAt), asc(users.name));
}

/** Preserve personal notes, estimates and progress when editing assignments. */
export async function syncTeammates(
  tx: TenantTx,
  agencyId: string,
  postId: string,
  wanted: readonly WantedTeammate[],
  actor: Actor,
) {
  const rows = await tx
    .select({
      id: contentTeammates.userId,
      assignmentNote: contentTeammates.assignmentNote,
      requireEstimate: contentTeammates.requireEstimate,
    })
    .from(contentTeammates)
    .where(eq(contentTeammates.postId, postId));
  const current = new Map(rows.map((row) => [row.id, row]));
  const wantedIds = wanted.map((mate) => mate.userId);
  const leaving = [...current.keys()].filter((id) => !wantedIds.includes(id));
  const joining = wanted.filter((mate) => !current.has(mate.userId));
  const changed = wanted.filter((mate) => {
    const old = current.get(mate.userId);
    return (
      old &&
      ((mate.assignmentNote !== undefined &&
        (mate.assignmentNote || null) !== old.assignmentNote) ||
        (mate.requireEstimate !== undefined && mate.requireEstimate !== old.requireEstimate))
    );
  });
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
          assignmentNote: mate.assignmentNote || null,
          requireEstimate: mate.requireEstimate ?? false,
        })),
      )
      .onConflictDoNothing();
  }
  for (const mate of changed) {
    await tx
      .update(contentTeammates)
      .set({
        assignmentNote: mate.assignmentNote === undefined ? undefined : mate.assignmentNote || null,
        requireEstimate: mate.requireEstimate,
        updatedAt: new Date(),
      })
      .where(and(eq(contentTeammates.postId, postId), eq(contentTeammates.userId, mate.userId)));
  }
  if (leaving.length || joining.length || changed.length) {
    await recordAudit(tx, agencyId, actor, {
      action: "content.team_changed",
      targetType: "content_post",
      targetId: postId,
      after: {
        added: joining.map((mate) => mate.userId),
        removed: leaving,
      },
    });
  }
}
