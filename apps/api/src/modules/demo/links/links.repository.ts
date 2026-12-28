import { Inject, Injectable } from "@nestjs/common";
import type { AuditAction, CreateDemoLink } from "@cpsdesk/contracts";
import {
  and,
  count,
  demoLinks,
  desc,
  eq,
  gt,
  isNull,
  recordAudit,
  sql,
  withTenant,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { offsetOf } from "../../../core/http/paging";
import { canExtend, stateOf, type DemoLinkRow } from "./link-state";

type NewLink = CreateDemoLink & { codeHash: string; copySubdomain: string; endsAt: Date };

const listed = isNull(demoLinks.deleteRequestedAt);
/** Takes a place: its copy is there, or on its way, and can still be used. */
const open = and(
  listed,
  isNull(demoLinks.stoppedAt),
  isNull(demoLinks.failedAt),
  gt(demoLinks.endsAt, sql`now()`),
);

/** demo_links of the main demo, whose id every query runs under. */
@Injectable()
export class DemoLinksRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  page(agencyId: string, page: number, size: number) {
    return withTenant(this.db, agencyId, async (tx) => ({
      rows: await tx
        .select()
        .from(demoLinks)
        .where(listed)
        .orderBy(desc(demoLinks.createdAt), desc(demoLinks.id))
        .limit(size)
        .offset(offsetOf(page)),
      total: await countOf(tx, listed),
      active: await countOf(tx, open),
    }));
  }

  /** The new link, or "full" when as many demos are open as may be at once. */
  create(agencyId: string, link: NewLink, limit: number, actor: Actor) {
    return withTenant(this.db, agencyId, async (tx): Promise<DemoLinkRow | "full"> => {
      if (await isFull(tx, agencyId, limit)) return "full";
      const [row] = await tx
        .insert(demoLinks)
        .values({ agencyId, ...link })
        .returning();
      await audit(tx, actor, "demo_link.created", row!, { days: link.days });
      return row!;
    });
  }

  /** Adds days from its end, or from now once that has passed or it was stopped. */
  extend(agencyId: string, id: string, days: number, limit: number, actor: Actor) {
    return withTenant(
      this.db,
      agencyId,
      async (tx): Promise<DemoLinkRow | "full" | "gone" | null> => {
        const before = await lockLink(tx, id);
        if (!before) return null;
        if (!canExtend(before)) return "gone";
        const isOver = ["ended", "stopped"].includes(stateOf(before));
        if (isOver && (await isFull(tx, agencyId, limit))) return "full";
        const from = isOver ? sql`now()` : sql`${demoLinks.endsAt}`;
        const [row] = await tx
          .update(demoLinks)
          .set({ endsAt: sql`${from} + make_interval(days => ${days})`, stoppedAt: null })
          .where(eq(demoLinks.id, id))
          .returning();
        await audit(tx, actor, "demo_link.extended", row!, { days });
        return row!;
      },
    );
  }

  find(agencyId: string, id: string): Promise<DemoLinkRow | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const rows = await tx
        .select()
        .from(demoLinks)
        .where(and(eq(demoLinks.id, id), listed));
      return rows[0] ?? null;
    });
  }

  async markStopped(agencyId: string, id: string, actor: Actor): Promise<DemoLinkRow | null> {
    return this.mark(agencyId, id, { stoppedAt: new Date() }, "demo_link.stopped", actor);
  }

  /** Off the list. The keeper deletes the copy, then the link itself. */
  async markDeleted(agencyId: string, id: string, actor: Actor): Promise<DemoLinkRow | null> {
    return this.mark(agencyId, id, { deleteRequestedAt: new Date() }, "demo_link.deleted", actor);
  }

  private mark(
    agencyId: string,
    id: string,
    set: Partial<Pick<DemoLinkRow, "stoppedAt" | "deleteRequestedAt">>,
    action: AuditAction,
    actor: Actor,
  ) {
    return withTenant(this.db, agencyId, async (tx) => {
      const [row] = await tx
        .update(demoLinks)
        .set(set)
        .where(and(eq(demoLinks.id, id), listed))
        .returning();
      if (row) await audit(tx, actor, action, row);
      return row ?? null;
    });
  }
}

const countOf = async (tx: TenantTx, condition: typeof open) => {
  const [row] = await tx.select({ total: count() }).from(demoLinks).where(condition);
  return row!.total;
};

/** Counted under a lock, so two links made at the same moment can't both take the last place. */
async function isFull(tx: TenantTx, agencyId: string, limit: number): Promise<boolean> {
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtext('demo_links'), hashtext(${agencyId}))`,
  );
  return (await countOf(tx, open)) >= limit;
}

async function lockLink(tx: TenantTx, id: string): Promise<DemoLinkRow | null> {
  const [row] = await tx
    .select()
    .from(demoLinks)
    .where(and(eq(demoLinks.id, id), listed))
    .for("update");
  return row ?? null;
}

/** The trail names the company, not the visitor: it outlives a deleted link. */
const audit = (
  tx: TenantTx,
  actor: Actor,
  action: AuditAction,
  { id, agencyId }: DemoLinkRow,
  after?: { days: number },
) => recordAudit(tx, agencyId, actor, { action, targetType: "demo_link", targetId: id, after });
