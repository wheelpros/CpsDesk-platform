import { Inject, Injectable } from "@nestjs/common";
import type { InquiryStatus } from "@cpsdesk/contracts";
import {
  eq,
  inquiries,
  recordAudit,
  withTenant,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { questionsOf, saveQuestions } from "../inquiry-questions.repository";

type InquiryRow = typeof inquiries.$inferSelect;

/** Opening, closing, copying and deleting inquiries. */
@Injectable()
export class InquiryLifecycleRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** False when there is no such inquiry. */
  async setStatus(
    agencyId: string,
    id: string,
    status: InquiryStatus,
    actor: Actor,
  ): Promise<boolean> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [before] = await tx.select().from(inquiries).where(eq(inquiries.id, id)).for("update");
      if (!before) return false;
      if (before.status === status) return true;
      await tx
        .update(inquiries)
        .set({ status, version: before.version + 1, updatedAt: new Date() })
        .where(eq(inquiries.id, id));
      await recordAudit(tx, agencyId, actor, {
        action: status === "open" ? "inquiry.opened" : "inquiry.closed",
        targetType: "inquiry",
        targetId: id,
        before: { status: before.status },
        after: { status },
      });
      return true;
    });
  }

  /** The copy's id: closed, so it can be checked before it takes answers. Null when there is no such inquiry. */
  async duplicate(agencyId: string, id: string, actor: Actor): Promise<string | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [source] = await tx.select().from(inquiries).where(eq(inquiries.id, id));
      if (!source) return null;
      const [copy] = await tx
        .insert(inquiries)
        .values({
          ...copiedFrom(source),
          slug: await freeSlug(tx, `${source.slug}-copy`),
          status: "closed",
          version: 1,
        })
        .returning({ id: inquiries.id });
      const questions = await questionsOf(tx, id);
      await saveQuestions(
        tx,
        agencyId,
        copy!.id,
        questions.map((question) => ({ ...question, id: null })),
      );
      await recordAudit(tx, agencyId, actor, {
        action: "inquiry.duplicated",
        targetType: "inquiry",
        targetId: copy!.id,
        after: { from: id },
      });
      return copy!.id;
    });
  }

  /** Its leads go with it; clients made from them stay. False when there is no such inquiry. */
  async delete(agencyId: string, id: string, actor: Actor): Promise<boolean> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [gone] = await tx
        .delete(inquiries)
        .where(eq(inquiries.id, id))
        .returning({ title: inquiries.title });
      if (!gone) return false;
      await recordAudit(tx, agencyId, actor, {
        action: "inquiry.deleted",
        targetType: "inquiry",
        targetId: id,
        label: gone.title,
        before: gone,
      });
      return true;
    });
  }
}

function copiedFrom(source: InquiryRow) {
  const {
    agencyId,
    ownerUserId,
    title,
    intro,
    thankYou,
    reference,
    closesOn,
    emailRule,
    phoneRule,
  } = source;
  return {
    agencyId,
    ownerUserId,
    title,
    intro,
    thankYou,
    reference,
    closesOn,
    emailRule,
    phoneRule,
  };
}

/** The slug, or the slug with -2, -3 … when it is taken. */
async function freeSlug(tx: TenantTx, slug: string): Promise<string> {
  const taken = new Set(
    (await tx.select({ slug: inquiries.slug }).from(inquiries)).map((row) => row.slug),
  );
  let candidate = slug.slice(0, 60);
  for (let n = 2; taken.has(candidate); n++) candidate = `${slug.slice(0, 56)}-${n}`;
  return candidate;
}
