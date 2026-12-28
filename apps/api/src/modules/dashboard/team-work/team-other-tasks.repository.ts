import {
  and,
  asc,
  clientAccounts,
  contentPosts,
  contentTeammates,
  eq,
  inquiries,
  inquiryLeads,
  sql,
  userPhotos,
  users,
  type TenantTx,
} from "@cpsdesk/db";
import type { PostInput } from "@cpsdesk/contracts";
import { missingPostInputs, postInputFacts } from "../../content/posts/own-part/post-missing";
import { postScope } from "../../content/content-scope";
import type { StaffViewer } from "../../projects/project-viewer";
import type { TeamAssignmentRow } from "./team-work.repository";

/*
 * Team tasks beyond phases, inside the caller's transaction: posts with
 * people on them, and leads nobody has called yet.
 */

export interface TeamPostRow {
  postId: string;
  title: string;
  clientName: string | null;
  dueDate: string | null;
}

/** A teammate's part of a post, shaped like a phase assignment. */
export type TeamPostPartRow = Omit<TeamAssignmentRow, "phaseId" | "missing"> & {
  postId: string;
  missing: PostInput[];
};

export interface TeamLeadRow {
  leadId: string;
  title: string;
  inquiryId: string;
  inquiryTitle: string;
  owner: Omit<TeamAssignmentRow, "phaseId" | "status" | "missing">;
}

const hasTeammates = sql`exists (select 1 from content_teammates ct
  where ct.post_id = "content_posts"."id")`;

/** Posts the viewer may see that someone works on, with their active people. */
export async function teamPosts(tx: TenantTx, viewer: StaffViewer) {
  const visible = and(postScope({ ...viewer, kind: "staff" }), hasTeammates);
  const posts: TeamPostRow[] = await tx
    .select({
      postId: contentPosts.id,
      title: contentPosts.title,
      clientName: clientAccounts.name,
      dueDate: sql<string | null>`coalesce(${contentPosts.dueDate}, ${contentPosts.date})::text`,
    })
    .from(contentPosts)
    .leftJoin(clientAccounts, eq(clientAccounts.id, contentPosts.clientAccountId))
    .where(visible);
  const rows = await tx
    .select({
      postId: contentTeammates.postId,
      userId: users.id,
      name: users.name,
      role: users.role,
      photoSha256: userPhotos.sha256,
      status: contentTeammates.status,
      inputs: contentTeammates.inputs,
      facts: postInputFacts,
    })
    .from(contentTeammates)
    .innerJoin(contentPosts, eq(contentPosts.id, contentTeammates.postId))
    .innerJoin(users, eq(users.id, contentTeammates.userId))
    .leftJoin(userPhotos, eq(userPhotos.userId, users.id))
    .where(and(visible, eq(users.status, "active")))
    .orderBy(asc(users.name), asc(users.id));
  const parts: TeamPostPartRow[] = rows.map(({ inputs, facts, ...part }) => ({
    ...part,
    missing: missingPostInputs(inputs, facts),
  }));
  return { posts, parts };
}

/** New leads, on every inquiry or only on those one person owns. */
export async function teamNewLeads(tx: TenantTx, ownerOnly: string | null): Promise<TeamLeadRow[]> {
  const rows = await tx
    .select({
      leadId: inquiryLeads.id,
      title: inquiryLeads.name,
      inquiryId: inquiries.id,
      inquiryTitle: inquiries.title,
      userId: users.id,
      name: users.name,
      role: users.role,
      photoSha256: userPhotos.sha256,
    })
    .from(inquiryLeads)
    .innerJoin(inquiries, eq(inquiries.id, inquiryLeads.inquiryId))
    .innerJoin(users, eq(users.id, inquiries.ownerUserId))
    .leftJoin(userPhotos, eq(userPhotos.userId, users.id))
    .where(
      and(
        eq(inquiryLeads.status, "new"),
        ownerOnly ? eq(inquiries.ownerUserId, ownerOnly) : undefined,
      ),
    );
  return rows.map(({ userId, name, role, photoSha256, ...lead }) => ({
    ...lead,
    owner: { userId, name, role, photoSha256 },
  }));
}
