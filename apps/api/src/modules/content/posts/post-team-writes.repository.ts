import type { PostInput } from "@cpsdesk/contracts";
import {
  and,
  contentTeammates,
  eq,
  inArray,
  recordAudit,
  type Actor,
  type TenantTx,
} from "@cpsdesk/db";
import type { WantedTeammate, WorkStatus } from "./post-teammates.repository";

interface SavedTeammate {
  id: string;
  inputs: PostInput[];
  assignmentNote: string | null;
  requireEstimate: boolean;
  status: WorkStatus;
}

const sameInputs = (one: readonly PostInput[], other: readonly PostInput[]) =>
  one.length === other.length && one.every((input) => other.includes(input));

/** The inputs, status, note or estimate the editor changed for someone already on the post, or null. */
function editOf(saved: SavedTeammate, wanted: WantedTeammate) {
  const note = wanted.assignmentNote === undefined ? saved.assignmentNote : wanted.assignmentNote;
  const next = {
    inputs: wanted.inputs ?? saved.inputs,
    assignmentNote: note || null,
    requireEstimate: wanted.requireEstimate ?? saved.requireEstimate,
    status: wanted.status ?? saved.status,
  };
  const isBriefed =
    next.assignmentNote !== saved.assignmentNote ||
    next.requireEstimate !== saved.requireEstimate ||
    !sameInputs(next.inputs, saved.inputs);
  const isMoved = next.status !== saved.status;
  return isBriefed || isMoved ? { userId: saved.id, isBriefed, isMoved, ...next } : null;
}
type Edit = NonNullable<ReturnType<typeof editOf>>;

/**
 * Makes the post's people exactly these. Those who stay keep their own note and
 * estimate, and anything the editor left out, their progress included.
 */
export async function syncTeammates(
  tx: TenantTx,
  agencyId: string,
  postId: string,
  wanted: readonly WantedTeammate[],
  actor: Actor,
) {
  const rows: SavedTeammate[] = await tx
    .select({
      id: contentTeammates.userId,
      inputs: contentTeammates.inputs,
      assignmentNote: contentTeammates.assignmentNote,
      requireEstimate: contentTeammates.requireEstimate,
      status: contentTeammates.status,
    })
    .from(contentTeammates)
    .where(eq(contentTeammates.postId, postId))
    .for("update");
  const saved = new Map(rows.map((row) => [row.id, row]));
  const wantedIds = new Set(wanted.map((mate) => mate.userId));
  const leaving = rows.map((row) => row.id).filter((id) => !wantedIds.has(id));
  const joining = wanted.filter((mate) => !saved.has(mate.userId));
  const edits = wanted.flatMap((mate) => {
    const row = saved.get(mate.userId);
    return (row && editOf(row, mate)) ?? [];
  });
  await removePeople(tx, postId, leaving);
  await addPeople(tx, agencyId, postId, joining);
  await editPeople(tx, postId, edits);

  const target = { targetType: "content_post", targetId: postId } as const;
  if (leaving.length || joining.length || edits.some((edit) => edit.isBriefed)) {
    await recordAudit(tx, agencyId, actor, {
      action: "content.team_changed",
      ...target,
      after: { added: joining.map((mate) => mate.userId), removed: leaving },
    });
  }
  const moved = edits.filter((edit) => edit.isMoved);
  if (moved.length) {
    await recordAudit(tx, agencyId, actor, {
      action: "content.team_status_set",
      ...target,
      after: { statuses: moved.map(({ userId, status }) => ({ userId, status })) },
    });
  }
}

async function removePeople(tx: TenantTx, postId: string, ids: string[]) {
  if (!ids.length) return;
  await tx
    .delete(contentTeammates)
    .where(and(eq(contentTeammates.postId, postId), inArray(contentTeammates.userId, ids)));
}

async function addPeople(
  tx: TenantTx,
  agencyId: string,
  postId: string,
  people: readonly WantedTeammate[],
) {
  if (!people.length) return;
  await tx
    .insert(contentTeammates)
    .values(
      people.map((mate) => ({
        agencyId,
        postId,
        userId: mate.userId,
        inputs: mate.inputs ?? [],
        assignmentNote: mate.assignmentNote || null,
        requireEstimate: mate.requireEstimate ?? false,
        status: mate.status ?? "todo",
      })),
    )
    .onConflictDoNothing();
}

async function editPeople(tx: TenantTx, postId: string, edits: readonly Edit[]) {
  const updatedAt = new Date();
  for (const { userId, inputs, assignmentNote, requireEstimate, status } of edits) {
    await tx
      .update(contentTeammates)
      .set({ inputs, assignmentNote, requireEstimate, status, updatedAt })
      .where(and(eq(contentTeammates.postId, postId), eq(contentTeammates.userId, userId)));
  }
}
