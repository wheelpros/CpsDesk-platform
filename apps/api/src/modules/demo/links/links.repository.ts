import { Inject, Injectable } from "@nestjs/common";
import { PAGE_SIZE, type CreateDemoLink, type DemoLinksQuery } from "@cpsdesk/contracts";
import {
  and,
  count,
  demoLinks,
  desc,
  eq,
  gt,
  inArray,
  isNull,
  sql,
  withTenant,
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

  page(agencyId: string, { page, ids }: DemoLinksQuery) {
    const wanted = and(listed, ids && inArray(demoLinks.id, ids));
    return withTenant(this.db, agencyId, async (tx) => ({
      rows: await tx
        .select()
        .from(demoLinks)
        .where(wanted)
        .orderBy(desc(demoLinks.createdAt), desc(demoLinks.id))
        .limit(PAGE_SIZE)
        .offset(offsetOf(page)),
      total: await countOf(tx, wanted),
      active: await countOf(tx, open),
    }));
  }

  /** The new link, or "full" when as many demos are open as may be at once. */
  create(agencyId: string, link: NewLink, limit: number) {
    return withTenant(this.db, agencyId, async (tx): Promise<DemoLinkRow | "full"> => {
      if (await isFull(tx, agencyId, limit)) return "full";
      const [row] = await tx
        .insert(demoLinks)
        .values({ agencyId, ...link })
        .returning();
      return row!;
    });
  }

  /** Adds days from its end, or from now once that has passed or it was stopped. */
  extend(agencyId: string, id: string, days: number, limit: number) {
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

  markStopped(agencyId: string, id: string): Promise<DemoLinkRow | null> {
    return this.mark(agencyId, id, { stoppedAt: new Date() });
  }

  /** Off the list. The keeper deletes the copy, then the link itself. */
  markDeleted(agencyId: string, id: string): Promise<DemoLinkRow | null> {
    return this.mark(agencyId, id, { deleteRequestedAt: new Date() });
  }

  private mark(
    agencyId: string,
    id: string,
    set: Partial<Pick<DemoLinkRow, "stoppedAt" | "deleteRequestedAt">>,
  ): Promise<DemoLinkRow | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [row] = await tx
        .update(demoLinks)
        .set(set)
        .where(and(eq(demoLinks.id, id), listed))
        .returning();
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
