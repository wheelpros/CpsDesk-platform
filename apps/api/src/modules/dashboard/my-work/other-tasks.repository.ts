import type { AssignmentStatus, EstimatedPart, PostInput } from "@cpsdesk/contracts";
import {
  and,
  clientAccounts,
  contentPosts,
  contentTeammates,
  eq,
  inquiries,
  inquiryLeads,
  sql,
  type TenantTx,
} from "@cpsdesk/db";
import { missingPostInputs, postInputFacts } from "../../content/posts/own-part/post-missing";

/*
 * The dashboard's tasks beyond phases, inside the caller's transaction:
 * posts the person works on and new leads on the inquiries they own.
 */

export interface MyPostRow extends EstimatedPart {
  postId: string;
  title: string;
  clientName: string | null;
  dueDate: string | null;
  myStatus: AssignmentStatus;
  missing: PostInput[];
}

export interface MyLeadRow {
  leadId: string;
  title: string;
  inquiryId: string;
  inquiryTitle: string;
}

/** Posts the person is a teammate on, drafts included, with what they still have to add. */
export async function myPosts(tx: TenantTx, userId: string): Promise<MyPostRow[]> {
  const rows = await tx
    .select({
      postId: contentPosts.id,
      title: contentPosts.title,
      clientName: clientAccounts.name,
      dueDate: sql<string | null>`coalesce(${contentPosts.dueDate}, ${contentPosts.date})::text`,
      myStatus: contentTeammates.status,
      requireEstimate: contentTeammates.requireEstimate,
      estimateMinutes: contentTeammates.estimateMinutes,
      inputs: contentTeammates.inputs,
      facts: postInputFacts,
    })
    .from(contentTeammates)
    .innerJoin(contentPosts, eq(contentPosts.id, contentTeammates.postId))
    .leftJoin(clientAccounts, eq(clientAccounts.id, contentPosts.clientAccountId))
    .where(eq(contentTeammates.userId, userId));
  return rows.map(({ inputs, facts, ...post }) => ({
    ...post,
    missing: missingPostInputs(inputs, facts),
  }));
}

/** Leads nobody has called yet, on inquiries the person owns. */
export function myNewLeads(tx: TenantTx, userId: string): Promise<MyLeadRow[]> {
  return tx
    .select({
      leadId: inquiryLeads.id,
      title: inquiryLeads.name,
      inquiryId: inquiries.id,
      inquiryTitle: inquiries.title,
    })
    .from(inquiryLeads)
    .innerJoin(inquiries, eq(inquiries.id, inquiryLeads.inquiryId))
    .where(and(eq(inquiries.ownerUserId, userId), eq(inquiryLeads.status, "new")));
}
