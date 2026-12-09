import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  eq,
  inArray,
  notifications,
  sql,
  users,
  clientAccounts,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import type { NotificationCategory, NotificationTarget } from "@cpsdesk/contracts";
import { DB } from "../../../core/database/database.module";
import type { RecordedNotice } from "./notification-event";

export interface NewNotice {
  type: string;
  category: NotificationCategory;
  targetType: NotificationTarget;
  targetId: string;
  params: Record<string, string | number>;
  groupKey: string | null;
}

/** Writes notices. Reading them belongs to the inbox. */
@Injectable()
export class NotificationWritesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /**
   * Gives the notice to whichever of these people may receive it: active,
   * on a side that gets this category, and on the client side only the
   * company's owner. Answers each notice given, and to whom.
   */
  async record(
    agencyId: string,
    userIds: readonly string[],
    kinds: readonly ("staff" | "client")[],
    notice: NewNotice,
  ): Promise<RecordedNotice[]> {
    if (userIds.length === 0 || kinds.length === 0) return [];
    return withTenant(this.db, agencyId, async (tx) => {
      const recipients = await tx
        .select({ id: users.id })
        .from(users)
        .leftJoin(
          clientAccounts,
          and(
            eq(clientAccounts.agencyId, users.agencyId),
            eq(clientAccounts.id, users.clientAccountId),
          ),
        )
        .where(
          and(
            inArray(users.id, [...userIds]),
            eq(users.status, "active"),
            inArray(users.kind, [...kinds]),
            sql`(${users.kind} = 'staff' or ${clientAccounts.ownerUserId} = ${users.id})`,
          ),
        );
      if (recipients.length === 0) return [];
      return tx
        .insert(notifications)
        .values(recipients.map((person) => ({ agencyId, userId: person.id, ...notice })))
        .onConflictDoUpdate({
          target: [notifications.agencyId, notifications.userId, notifications.groupKey],
          targetWhere: sql`${notifications.readAt} is null and ${notifications.groupKey} is not null`,
          set: {
            groupCount: sql`${notifications.groupCount} + 1`,
            params: sql`excluded.params`,
            createdAt: sql`now()`,
          },
        })
        .returning({ id: notifications.id, userId: notifications.userId });
    });
  }

  /** The target was deleted: its notices stay, but no longer link anywhere. */
  async targetGone(agencyId: string, targetType: NotificationTarget, targetId: string) {
    await withTenant(this.db, agencyId, (tx) =>
      tx
        .update(notifications)
        .set({ targetGoneAt: sql`now()` })
        .where(
          and(
            eq(notifications.targetType, targetType),
            eq(notifications.targetId, targetId),
            sql`${notifications.targetGoneAt} is null`,
          ),
        ),
    );
  }
}
