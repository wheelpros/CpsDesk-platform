import { Inject, Injectable } from "@nestjs/common";
import { PAGE_SIZE, type LeadPage, type LeadSummary, type LeadsQuery } from "@cpsdesk/contracts";
import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  inquiries,
  inquiryLeads,
  or,
  sql,
  withTenant,
  type Db,
  type SQL,
  type TenantTx,
} from "@cpsdesk/db";
import { unread } from "../manage/inquiry-summary.repository";
import { DB } from "../../../core/database/database.module";
import { containsPattern, offsetOf } from "../../../core/http/paging";

export interface LeadDates {
  from?: string;
  to?: string;
  timeZone: string;
}
export type LeadsPageData = Pick<LeadPage, "items" | "total" | "counts">;

/** Leads across inquiries, newest first. Every query runs inside the agency's transaction. */
@Injectable()
export class LeadsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** `ownerUserId` keeps only the leads of inquiries that person owns. */
  async page(
    agencyId: string,
    query: LeadsQuery,
    ownerUserId: string | null,
    dates?: LeadDates,
  ): Promise<LeadsPageData> {
    const scope = and(
      dates?.from
        ? sql`${inquiryLeads.submittedAt} >= (${dates.from}::date::timestamp at time zone ${dates.timeZone})`
        : undefined,
      dates?.to
        ? sql`${inquiryLeads.submittedAt} < ((${dates.to}::date + 1)::timestamp at time zone ${dates.timeZone})`
        : undefined,
      query.inquiry ? eq(inquiryLeads.inquiryId, query.inquiry) : undefined,
      query.client ? eq(inquiryLeads.clientAccountId, query.client) : undefined,
      query.owner ? eq(inquiries.ownerUserId, query.owner) : undefined,
      ownerUserId ? eq(inquiries.ownerUserId, ownerUserId) : undefined,
      query.q ? matching(query.q) : undefined,
    );
    const where = and(scope, query.status ? eq(inquiryLeads.status, query.status) : undefined);
    return withTenant(this.db, agencyId, async (tx) => {
      const rows = await summaries(tx)
        .where(where)
        .orderBy(desc(inquiryLeads.submittedAt), asc(inquiryLeads.id))
        .limit(PAGE_SIZE)
        .offset(offsetOf(query.page));
      const [total] = await counted(tx).where(where);
      return { items: rows.map(toSummary), total: total!.n, counts: await countsBy(tx, scope) };
    });
  }

  /** New leads, on every inquiry or only on those one person owns. */
  async countNew(agencyId: string, userId: string, ownerUserId: string | null): Promise<number> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [row] = await counted(tx).where(
        and(unread(userId), ownerUserId ? eq(inquiries.ownerUserId, ownerUserId) : undefined),
      );
      return row!.n;
    });
  }
}

const matching = (q: string) =>
  or(
    ilike(inquiryLeads.name, containsPattern(q)),
    ilike(inquiryLeads.email, containsPattern(q)),
    ilike(inquiryLeads.phone, containsPattern(q)),
  );

export const summaries = (tx: TenantTx) =>
  tx
    .select({ lead: inquiryLeads, inquiry: { id: inquiries.id, title: inquiries.title } })
    .from(inquiryLeads)
    .innerJoin(inquiries, eq(inquiries.id, inquiryLeads.inquiryId));

type SummaryRow = Awaited<ReturnType<typeof summaries>>[number];

export const toSummary = ({ lead, inquiry }: SummaryRow): LeadSummary => ({
  id: lead.id,
  name: lead.name,
  email: lead.email,
  phone: lead.phone,
  status: lead.status,
  source: lead.source,
  submittedAt: lead.submittedAt.toISOString(),
  inquiry,
});

const counted = (tx: TenantTx) =>
  tx
    .select({ n: count() })
    .from(inquiryLeads)
    .innerJoin(inquiries, eq(inquiries.id, inquiryLeads.inquiryId));

async function countsBy(tx: TenantTx, scope: SQL | undefined): Promise<LeadPage["counts"]> {
  const rows = await tx
    .select({ status: inquiryLeads.status, n: count() })
    .from(inquiryLeads)
    .innerJoin(inquiries, eq(inquiries.id, inquiryLeads.inquiryId))
    .where(scope)
    .groupBy(inquiryLeads.status);
  const counts = { new: 0, contacted: 0, client: 0, archived: 0 };
  for (const row of rows) counts[row.status] = row.n;
  return counts;
}
