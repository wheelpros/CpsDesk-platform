import { Inject, Injectable } from "@nestjs/common";
import {
  PAGE_SIZE,
  type InquiriesQuery,
  type InquiryDetail,
  type InquiryStats,
  type InquirySummary,
} from "@cpsdesk/contracts";
import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  inArray,
  inquiries,
  or,
  sql,
  users,
  withTenant,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { containsPattern, offsetOf } from "../../../core/http/paging";
import { questionsOf } from "../inquiry-questions";
import { leadCounts, ownersListed, statsOf } from "./inquiry-summary";
import { takingAnswers } from "../taking-answers";

interface NamedRow {
  id: string;
  name: string;
}

export interface InquiriesPageData {
  items: InquirySummary[];
  total: number;
  stats: InquiryStats;
  owners: NamedRow[];
}

/** Reading inquiries as staff. Every query runs inside the agency's transaction. */
@Injectable()
export class InquiriesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async page(agencyId: string, query: InquiriesQuery): Promise<InquiriesPageData> {
    const where = and(
      query.q
        ? or(
            ilike(inquiries.title, containsPattern(query.q)),
            ilike(inquiries.reference, containsPattern(query.q)),
          )
        : undefined,
      query.owner ? eq(inquiries.ownerUserId, query.owner) : undefined,
      query.status === "open" ? takingAnswers : undefined,
      query.status === "closed" ? sql`not ${takingAnswers}` : undefined,
    );
    return withTenant(this.db, agencyId, async (tx) => {
      const items = await summaries(tx)
        .where(where)
        .orderBy(desc(inquiries.createdAt), asc(inquiries.id))
        .limit(PAGE_SIZE)
        .offset(offsetOf(query.page));
      const [total] = await tx.select({ n: count() }).from(inquiries).where(where);
      return {
        items: await withCounts(tx, items),
        total: total!.n,
        stats: await statsOf(tx),
        owners: await ownersListed(tx),
      };
    });
  }

  async find(agencyId: string, id: string): Promise<Omit<InquiryDetail, "canManage"> | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [row] = await summaries(tx).where(eq(inquiries.id, id));
      if (!row) return null;
      const [summary] = await withCounts(tx, [row]);
      return {
        ...summary!,
        intro: row.inquiry.intro,
        thankYou: row.inquiry.thankYou,
        emailRule: row.inquiry.emailRule,
        phoneRule: row.inquiry.phoneRule,
        version: row.inquiry.version,
        questions: await questionsOf(tx, id),
      };
    });
  }

  /** Active staff who can follow leads up: account managers and the Director. */
  async possibleOwners(agencyId: string): Promise<NamedRow[]> {
    return withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ id: users.id, name: users.name })
        .from(users)
        .where(
          and(
            eq(users.kind, "staff"),
            eq(users.status, "active"),
            inArray(users.role, ["director", "account_manager"]),
          ),
        )
        .orderBy(asc(sql`lower(${users.name})`), asc(users.id)),
    );
  }
}

const summaries = (tx: TenantTx) =>
  tx
    .select({ inquiry: inquiries, owner: { id: users.id, name: users.name }, takingAnswers })
    .from(inquiries)
    .innerJoin(users, eq(users.id, inquiries.ownerUserId));

type SummaryRow = Awaited<ReturnType<typeof summaries>>[number];

async function withCounts(tx: TenantTx, rows: readonly SummaryRow[]): Promise<InquirySummary[]> {
  const counts = await leadCounts(
    tx,
    rows.map((row) => row.inquiry.id),
  );
  return rows.map(({ inquiry, owner, takingAnswers: isTaking }) => ({
    id: inquiry.id,
    title: inquiry.title,
    slug: inquiry.slug,
    reference: inquiry.reference,
    status: inquiry.status,
    closesOn: inquiry.closesOn,
    takingAnswers: isTaking,
    owner,
    leadCount: counts.get(inquiry.id)?.all ?? 0,
    newCount: counts.get(inquiry.id)?.fresh ?? 0,
    createdAt: inquiry.createdAt.toISOString(),
  }));
}
