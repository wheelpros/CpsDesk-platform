import { Inject, Injectable } from "@nestjs/common";
import type { HelpQuestion, SaveHelpQuestion } from "@cpsdesk/contracts";
import {
  asc,
  eq,
  helpQuestions,
  recordAudit,
  sql,
  withTenant,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../core/database/database.module";

const listed = {
  id: helpQuestions.id,
  question: helpQuestions.question,
  answer: helpQuestions.answer,
  hidden: helpQuestions.hidden,
};

/** An agency's questions and answers, in the order it set. */
@Injectable()
export class HelpCenterRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  list(agencyId: string): Promise<HelpQuestion[]> {
    return withTenant(this.db, agencyId, (tx) => listIn(tx));
  }

  async find(agencyId: string, id: string): Promise<HelpQuestion | null> {
    const [found] = await withTenant(this.db, agencyId, (tx) =>
      tx.select(listed).from(helpQuestions).where(eq(helpQuestions.id, id)),
    );
    return found ?? null;
  }

  /** Adds at the end; null when the Help Center is already full. */
  async add(agencyId: string, input: SaveHelpQuestion, limit: number, actor: Actor) {
    return withTenant(this.db, agencyId, async (tx) => {
      await lockOrder(tx, agencyId);
      const { rows } = await tx.execute<{ count: number; last: number }>(
        sql`select count(*)::int as count, coalesce(max(position), 0)::int as last from help_questions`,
      );
      const { count, last } = rows[0]!;
      if (count >= limit) return null;
      const [added] = await tx
        .insert(helpQuestions)
        .values({ agencyId, ...input, position: last + 1 })
        .returning(listed);
      await recordAudit(tx, agencyId, actor, {
        action: "help_question.added",
        targetType: "help_question",
        targetId: added!.id,
        after: { question: added!.question },
      });
      return added!;
    });
  }

  async update(agencyId: string, id: string, input: SaveHelpQuestion, actor: Actor) {
    return withTenant(this.db, agencyId, async (tx) => {
      const [before] = await tx
        .select(listed)
        .from(helpQuestions)
        .where(eq(helpQuestions.id, id))
        .for("update");
      if (!before) return null;
      const [after] = await tx
        .update(helpQuestions)
        .set(input)
        .where(eq(helpQuestions.id, id))
        .returning(listed);
      await recordAudit(tx, agencyId, actor, {
        action: "help_question.changed",
        targetType: "help_question",
        targetId: id,
        before: { question: before.question },
        after: { question: after!.question },
      });
      return after!;
    });
  }

  async remove(agencyId: string, id: string, actor: Actor): Promise<boolean> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [gone] = await tx
        .delete(helpQuestions)
        .where(eq(helpQuestions.id, id))
        .returning({ question: helpQuestions.question });
      if (!gone) return false;
      await recordAudit(tx, agencyId, actor, {
        action: "help_question.removed",
        targetType: "help_question",
        targetId: id,
        label: gone.question,
        clientAccountId: null,
        before: { question: gone.question },
      });
      return true;
    });
  }

  /** False unless ids are exactly the agency's questions. */
  async reorder(agencyId: string, ids: string[], actor: Actor): Promise<boolean> {
    return withTenant(this.db, agencyId, async (tx) => {
      await lockOrder(tx, agencyId);
      const current = await listIn(tx);
      const isSameSet =
        current.length === ids.length && current.every(({ id }) => ids.includes(id));
      if (!isSameSet) return false;
      for (const [index, id] of ids.entries()) {
        await tx
          .update(helpQuestions)
          .set({ position: index + 1 })
          .where(eq(helpQuestions.id, id));
      }
      await recordAudit(tx, agencyId, actor, {
        action: "help_question.reordered",
        targetType: "agency",
        targetId: agencyId,
      });
      return true;
    });
  }
}

function listIn(tx: TenantTx): Promise<HelpQuestion[]> {
  return tx
    .select(listed)
    .from(helpQuestions)
    .orderBy(asc(helpQuestions.position), asc(helpQuestions.createdAt));
}

/** Two adds or reorders at once would otherwise pick the same position. */
async function lockOrder(tx: TenantTx, agencyId: string) {
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtext('help_questions'), hashtext(${agencyId}))`,
  );
}
