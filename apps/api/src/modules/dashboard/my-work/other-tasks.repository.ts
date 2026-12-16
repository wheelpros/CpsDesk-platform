import type { AssignmentStatus } from "@cpsdesk/contracts";
import {
  and,
  clientAccounts,
  contentPosts,
  contentTeammates,
  eq,
  inquiries,
  inquiryLeads,
  or,
  sql,
  type TenantTx,
} from "@cpsdesk/db";
import { postStage } from "../../content/content-scope";

/*
 * The dashboard's tasks beyond phases, inside the caller's transaction:
 * posts the person works on and new leads on the inquiries they own.
 */

export interface MyPostRow {
  postId: string;
  title: string;
  clientName: string | null;
  dueDate: string | null;
  myStatus: AssignmentStatus;
  requireEstimate: boolean;
  estimateMinutes: number | null;
}

export interface MyLeadRow {
  leadId: string;
  title: string;
  inquiryId: string;
  inquiryTitle: string;
}

/** Posts the person is a teammate on; someone else's draft stays with its author. */
export function myPosts(tx: TenantTx, userId: string): Promise<MyPostRow[]> {
  return tx
    .select({
      postId: contentPosts.id,
      title: contentPosts.title,
      clientName: clientAccounts.name,
      dueDate: sql<string | null>`coalesce(${contentPosts.dueDate}, ${contentPosts.date})::text`,
      myStatus: contentTeammates.status,
      requireEstimate: contentTeammates.requireEstimate,
      estimateMinutes: contentTeammates.estimateMinutes,
    })
    .from(contentTeammates)
    .innerJoin(contentPosts, eq(contentPosts.id, contentTeammates.postId))
    .leftJoin(clientAccounts, eq(clientAccounts.id, contentPosts.clientAccountId))
    .where(
      and(
        eq(contentTeammates.userId, userId),
        or(eq(contentPosts.createdBy, userId), sql`${postStage} <> 'draft'`),
      ),
    );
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
