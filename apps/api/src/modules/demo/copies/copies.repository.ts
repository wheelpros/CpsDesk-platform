import { Inject, Injectable } from "@nestjs/common";
import { demoCopies, eq, isNull, sessions, withTenant, type Db } from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";

const TOUCH_EVERY_MS = 5 * 60 * 1000;

export type DemoCopyRow = typeof demoCopies.$inferSelect;

/** A visitor's copy, seen from inside it. The id always comes from the host or from the copy's own link. */
@Injectable()
export class DemoCopiesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Null for any agency that isn't a copy. */
  find(copyId: string): Promise<DemoCopyRow | null> {
    return withTenant(this.db, copyId, async (tx) => {
      const rows = await tx.select().from(demoCopies).where(eq(demoCopies.agencyId, copyId));
      return rows[0] ?? null;
    });
  }

  /** Notes that the copy is in use, at most every few minutes: it runs on every request. */
  async touch({ agencyId, lastUsedAt }: DemoCopyRow): Promise<void> {
    const now = new Date();
    if (lastUsedAt && now.getTime() - lastUsedAt.getTime() < TOUCH_EVERY_MS) return;
    await withTenant(this.db, agencyId, (tx) =>
      tx.update(demoCopies).set({ lastUsedAt: now }).where(eq(demoCopies.agencyId, agencyId)),
    );
  }

  async setEnd(copyId: string, endsAt: Date): Promise<void> {
    await withTenant(this.db, copyId, (tx) =>
      tx.update(demoCopies).set({ endsAt }).where(eq(demoCopies.agencyId, copyId)),
    );
  }

  /** Ends the copy this moment and signs out everyone in it. */
  async endNow(copyId: string): Promise<void> {
    const now = new Date();
    await withTenant(this.db, copyId, async (tx) => {
      await tx.update(demoCopies).set({ endsAt: now }).where(eq(demoCopies.agencyId, copyId));
      await tx.update(sessions).set({ revokedAt: now }).where(isNull(sessions.revokedAt));
    });
  }
}
