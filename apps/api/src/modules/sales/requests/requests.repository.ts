import { Inject, Injectable } from "@nestjs/common";
import {
  PAGE_SIZE,
  type DemoRequestPage,
  type DemoRequestsQuery,
  type DemoRequestStatus,
  type NewDemoRequest,
} from "@cpsdesk/contracts";
import {
  and,
  count,
  demoRequests,
  desc,
  eq,
  ilike,
  or,
  recordAudit,
  withTenant,
  type Actor,
  type Db,
  type SQL,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { containsPattern, offsetOf } from "../../../core/http/paging";

export type DemoRequestRow = typeof demoRequests.$inferSelect;

/** demo_requests of the sales desk. Every query runs inside its transaction. */
@Injectable()
export class DemoRequestsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async add(agencyId: string, request: NewDemoRequest): Promise<void> {
    await withTenant(this.db, agencyId, (tx) =>
      tx.insert(demoRequests).values({ agencyId, ...request }),
    );
  }

  page(agencyId: string, { page, search, status }: DemoRequestsQuery) {
    const matches = search ? matching(search) : undefined;
    const listed = and(matches, status ? eq(demoRequests.status, status) : undefined);
    return withTenant(this.db, agencyId, async (tx) => ({
      rows: await tx
        .select()
        .from(demoRequests)
        .where(listed)
        .orderBy(desc(demoRequests.receivedAt), desc(demoRequests.id))
        .limit(PAGE_SIZE)
        .offset(offsetOf(page)),
      total: await countOf(tx, listed),
      counts: await countsByStatus(tx, matches),
    }));
  }

  countNew(agencyId: string): Promise<number> {
    return withTenant(this.db, agencyId, (tx) => countOf(tx, eq(demoRequests.status, "new")));
  }

  setStatus(agencyId: string, id: string, status: DemoRequestStatus, actor: Actor) {
    return withTenant(this.db, agencyId, async (tx): Promise<DemoRequestRow | null> => {
      const [row] = await tx
        .update(demoRequests)
        .set({ status })
        .where(eq(demoRequests.id, id))
        .returning();
      if (!row) return null;
      await recordAudit(tx, agencyId, actor, {
        action: "demo_request.status_changed",
        targetType: "demo_request",
        targetId: id,
      });
      return row;
    });
  }

  saveNote(agencyId: string, id: string, note: string | null): Promise<DemoRequestRow | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [row] = await tx
        .update(demoRequests)
        .set({ note })
        .where(eq(demoRequests.id, id))
        .returning();
      return row ?? null;
    });
  }

  /** Forgets the person for good. The trail keeps the company's name alone. */
  remove(agencyId: string, id: string, actor: Actor): Promise<boolean> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [gone] = await tx
        .delete(demoRequests)
        .where(eq(demoRequests.id, id))
        .returning({ company: demoRequests.company });
      if (!gone) return false;
      await recordAudit(tx, agencyId, actor, {
        action: "demo_request.deleted",
        targetType: "demo_request",
        targetId: id,
        label: gone.company,
        clientAccountId: null,
      });
      return true;
    });
  }
}

const matching = (search: string) =>
  or(
    ilike(demoRequests.name, containsPattern(search)),
    ilike(demoRequests.company, containsPattern(search)),
  );

async function countOf(tx: TenantTx, condition: SQL | undefined): Promise<number> {
  const [row] = await tx.select({ total: count() }).from(demoRequests).where(condition);
  return row!.total;
}

async function countsByStatus(
  tx: TenantTx,
  condition: SQL | undefined,
): Promise<DemoRequestPage["counts"]> {
  const rows = await tx
    .select({ status: demoRequests.status, total: count() })
    .from(demoRequests)
    .where(condition)
    .groupBy(demoRequests.status);
  const counts = { new: 0, contacted: 0, demo_sent: 0, closed: 0 };
  for (const row of rows) counts[row.status] = row.total;
  return counts;
}
