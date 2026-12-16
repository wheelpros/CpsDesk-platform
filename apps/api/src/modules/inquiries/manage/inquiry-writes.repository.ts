import { Inject, Injectable } from "@nestjs/common";
import type { CreateInquiry, InquiryStatus, UpdateInquiry } from "@cpsdesk/contracts";
import {
  and,
  ne,
  eq,
  inquiries,
  recordAudit,
  withTenant,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { inquiryChanged, slugTaken } from "../inquiry-errors";
import { saveQuestions } from "../inquiry-questions.repository";

type InquiryRow = typeof inquiries.$inferSelect;

/** Creating and editing inquiries. */
@Injectable()
export class InquiryWritesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async create(agencyId: string, input: CreateInquiry, actor: Actor): Promise<string> {
    return withTenant(this.db, agencyId, async (tx) => {
      await refuseTakenSlug(tx, input.slug);
      const [row] = await tx
        .insert(inquiries)
        .values({ agencyId, ...columnsOf(input) })
        .returning({ id: inquiries.id });
      await saveQuestions(tx, agencyId, row!.id, input.questions);
      await recordAudit(tx, agencyId, actor, {
        action: "inquiry.created",
        targetType: "inquiry",
        targetId: row!.id,
        after: { title: input.title, slug: input.slug },
      });
      return row!.id;
    });
  }

  async update(agencyId: string, id: string, input: UpdateInquiry, actor: Actor): Promise<void> {
    await withTenant(this.db, agencyId, async (tx) => {
      const before = await lockAsSeen(tx, id, input.version);
      await refuseTakenSlug(tx, input.slug, id);
      await tx
        .update(inquiries)
        .set({ ...columnsOf(input), version: before.version + 1, updatedAt: new Date() })
        .where(eq(inquiries.id, id));
      await saveQuestions(tx, agencyId, id, input.questions);
      await recordAudit(tx, agencyId, actor, {
        action: "inquiry.updated",
        targetType: "inquiry",
        targetId: id,
        before: { title: before.title, slug: before.slug, status: before.status },
        after: { title: input.title, slug: input.slug, status: statusOf(input) },
      });
    });
  }
}

const statusOf = (input: CreateInquiry): InquiryStatus => (input.takingAnswers ? "open" : "closed");

function columnsOf(input: CreateInquiry) {
  return {
    title: input.title,
    intro: input.intro,
    thankYou: input.thankYou,
    reference: input.reference,
    slug: input.slug,
    ownerUserId: input.ownerUserId,
    emailRule: input.emailRule,
    phoneRule: input.phoneRule,
    closesOn: input.closesOn,
    status: statusOf(input),
  };
}

/** The inquiry, locked, as the person saw it. */
async function lockAsSeen(tx: TenantTx, id: string, version: number): Promise<InquiryRow> {
  const [row] = await tx
    .select()
    .from(inquiries)
    .where(and(eq(inquiries.id, id), eq(inquiries.version, version)))
    .for("update");
  if (!row) throw inquiryChanged();
  return row;
}

/** The unique key still guards a race; this gives the person a reason they can act on. */
async function refuseTakenSlug(tx: TenantTx, slug: string, exceptId?: string): Promise<void> {
  const [taken] = await tx
    .select({ id: inquiries.id })
    .from(inquiries)
    .where(and(eq(inquiries.slug, slug), exceptId ? ne(inquiries.id, exceptId) : undefined));
  if (taken) throw slugTaken();
}
