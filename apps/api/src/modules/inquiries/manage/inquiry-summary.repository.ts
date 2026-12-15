import type { InquiryStats } from "@cpsdesk/contracts";
import {
  count,
  currentAgency,
  eq,
  inArray,
  inquiries,
  inquiryLeads,
  sql,
  users,
  type TenantTx,
} from "@cpsdesk/db";
import { takingAnswers } from "../taking-answers";

/* The counts around the inquiries list, inside the caller's transaction. */

export const unread = (userId: string) =>
  sql`${inquiryLeads.status} = 'new' and not (${userId}::uuid = any(${inquiryLeads.readBy}))`;

export async function leadCounts(tx: TenantTx, ids: readonly string[], userId: string) {
  const counts = new Map<string, { all: number; fresh: number }>();
  if (!ids.length) return counts;
  const rows = await tx
    .select({
      id: inquiryLeads.inquiryId,
      all: count(),
      fresh: sql<number>`count(*) filter (where ${unread(userId)})::int`,
    })
    .from(inquiryLeads)
    .where(inArray(inquiryLeads.inquiryId, [...ids]))
    .groupBy(inquiryLeads.inquiryId);
  for (const { id, ...row } of rows) counts.set(id, row);
  return counts;
}

const agencyZone = sql`(select a.time_zone from agencies a where a.id = ${currentAgency})`;
const localMonth = sql`date_trunc('month', now() at time zone ${agencyZone})`;
/** The first instant of this month and of last month where the agency is. */
const thisMonth = sql`(${localMonth} at time zone ${agencyZone})`;
const lastMonth = sql`((${localMonth} - interval '1 month') at time zone ${agencyZone})`;

export async function statsOf(tx: TenantTx, userId: string): Promise<InquiryStats> {
  const [open] = await tx.select({ n: count() }).from(inquiries).where(takingAnswers);
  const [leads] = await tx
    .select({
      newLeads: sql<number>`count(*) filter (where ${unread(userId)})::int`,
      leadsThisMonth: sql<number>`count(*) filter (where ${inquiryLeads.submittedAt} >= ${thisMonth})::int`,
      leadsLastMonth: sql<number>`count(*) filter (where ${inquiryLeads.submittedAt} >= ${lastMonth}
        and ${inquiryLeads.submittedAt} < ${thisMonth})::int`,
      wonThisMonth: sql<number>`count(*) filter (where ${inquiryLeads.status} = 'client'
        and ${inquiryLeads.statusSince} >= ${thisMonth})::int`,
    })
    .from(inquiryLeads);
  return { takingAnswers: open!.n, ...leads! };
}

export async function ownersListed(tx: TenantTx): Promise<{ id: string; name: string }[]> {
  return tx
    .selectDistinct({ id: users.id, name: users.name })
    .from(inquiries)
    .innerJoin(users, eq(users.id, inquiries.ownerUserId))
    .orderBy(users.name, users.id);
}
