import { Inject, Injectable } from "@nestjs/common";
import type { PushSubscriptionInput } from "@cpsdesk/contracts";
import { and, eq, inArray, pushSubscriptions, withTenant, type Db } from "@cpsdesk/db";
import { DB } from "../../../../core/database/database.module";
import type { PushTarget } from "../../../../core/push/push-sender";

export type PushSubscriptionRow = typeof pushSubscriptions.$inferSelect;

@Injectable()
export class PushSubscriptionsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** A browser belongs to whoever subscribed it last: a shared computer moves to the new person. */
  async save(agencyId: string, userId: string, input: PushSubscriptionInput): Promise<void> {
    const keys = { userId, p256dh: input.keys.p256dh, auth: input.keys.auth };
    await withTenant(this.db, agencyId, (tx) =>
      tx
        .insert(pushSubscriptions)
        .values({ agencyId, endpoint: input.endpoint, ...keys })
        .onConflictDoUpdate({
          target: [pushSubscriptions.agencyId, pushSubscriptions.endpoint],
          set: keys,
        }),
    );
  }

  async remove(agencyId: string, userId: string, endpoint: string): Promise<void> {
    await withTenant(this.db, agencyId, (tx) =>
      tx
        .delete(pushSubscriptions)
        .where(and(eq(pushSubscriptions.userId, userId), eq(pushSubscriptions.endpoint, endpoint))),
    );
  }

  /** A browser the push service says is gone, whoever it belonged to. */
  async forget(agencyId: string, endpoint: string): Promise<void> {
    await withTenant(this.db, agencyId, (tx) =>
      tx.delete(pushSubscriptions).where(eq(pushSubscriptions.endpoint, endpoint)),
    );
  }

  async of(agencyId: string, userIds: string[]): Promise<(PushTarget & { userId: string })[]> {
    if (!userIds.length) return [];
    return withTenant(this.db, agencyId, (tx) =>
      tx
        .select({
          userId: pushSubscriptions.userId,
          endpoint: pushSubscriptions.endpoint,
          p256dh: pushSubscriptions.p256dh,
          auth: pushSubscriptions.auth,
        })
        .from(pushSubscriptions)
        .where(inArray(pushSubscriptions.userId, userIds)),
    );
  }
}
