import { Inject, Injectable } from "@nestjs/common";
import { and, eq, gt, isNull, pendingSignIns, users, withTenant, type Db } from "@cpsdesk/db";
import { DB } from "../../../database/database.module";
import type { UserRow } from "../../sessions/sessions.repository";

export type PendingRow = typeof pendingSignIns.$inferSelect;

/** pending_sign_ins: sign-ins that wait for their code. Scoped to one agency. */
@Injectable()
export class PendingSignInsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async create(
    agencyId: string,
    pending: { userId: string; tokenHash: string; isReplacing: boolean; expiresAt: Date },
  ): Promise<void> {
    await withTenant(this.db, agencyId, (tx) =>
      tx.insert(pendingSignIns).values({ agencyId, ...pending }),
    );
  }

  async findLive(
    agencyId: string,
    tokenHash: string,
  ): Promise<{ pending: PendingRow; user: UserRow } | null> {
    const rows = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ pending: pendingSignIns, user: users })
        .from(pendingSignIns)
        .innerJoin(users, eq(users.id, pendingSignIns.userId))
        .where(
          and(
            eq(pendingSignIns.tokenHash, tokenHash),
            gt(pendingSignIns.expiresAt, new Date()),
            eq(users.status, "active"),
          ),
        ),
    );
    return rows[0] ?? null;
  }

  /** Keeps the first secret offered, so two tabs show the same QR code. Returns the one kept. */
  async offerSecret(agencyId: string, id: string, sealedSecret: string): Promise<string | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      await tx
        .update(pendingSignIns)
        .set({ sealedSecret })
        .where(and(eq(pendingSignIns.id, id), isNull(pendingSignIns.sealedSecret)));
      const [row] = await tx
        .select({ sealedSecret: pendingSignIns.sealedSecret })
        .from(pendingSignIns)
        .where(eq(pendingSignIns.id, id));
      return row?.sealedSecret ?? null;
    });
  }

  /** Ends the wait. False when another request already did, so one code opens one session. */
  async finish(agencyId: string, id: string): Promise<boolean> {
    const finished = await withTenant(this.db, agencyId, (tx) =>
      tx
        .delete(pendingSignIns)
        .where(eq(pendingSignIns.id, id))
        .returning({ id: pendingSignIns.id }),
    );
    return finished.length > 0;
  }
}
