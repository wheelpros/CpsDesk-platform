import type { PostInput } from "@cpsdesk/contracts";
import { asc, contentTeammates, eq, sql, userPhotos, users, type TenantTx } from "@cpsdesk/db";

/* A post's people, read in the caller's agency transaction; post-team-writes changes them. */

export type WorkStatus = "todo" | "in_progress" | "done";

export interface WantedTeammate {
  userId: string;
  status?: WorkStatus;
  inputs?: PostInput[];
  assignmentNote?: string;
  requireEstimate?: boolean;
}

export interface PostTeammateRow {
  id: string;
  name: string;
  role: string | null;
  active: boolean;
  photoSha256: string | null;
  inputs: PostInput[];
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
      inputs: contentTeammates.inputs,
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
