import { Inject, Injectable } from "@nestjs/common";
import { and, count, desc, eq, notifications, sql, withTenant, type Db } from "@cpsdesk/db";
import { PAGE_SIZE, type NotificationCategory, type NotificationsQuery } from "@cpsdesk/contracts";
import { DB } from "../../../core/database/database.module";
import { offsetOf } from "../../../core/http/paging";

export type NotificationRow = typeof notifications.$inferSelect;

const unread = sql`${notifications.readAt} is null`;

/** One person's notices. Every query names the person, so nobody reaches another's. */
@Injectable()
export class NotificationsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async page(agencyId: string, userId: string, query: NotificationsQuery) {
    const where = and(
      eq(notifications.userId, userId),
      query.status === "unread" ? unread : undefined,
      query.category ? eq(notifications.category, query.category) : undefined,
    );
    return withTenant(this.db, agencyId, async (tx) => {
      const items = await tx
        .select()
        .from(notifications)
        .where(where)
        .orderBy(desc(notifications.createdAt), desc(notifications.id))
        .limit(PAGE_SIZE)
        .offset(offsetOf(query.page));
      const [counted] = await tx.select({ total: count() }).from(notifications).where(where);
      return { items, total: counted?.total ?? 0 };
    });
  }

  async find(agencyId: string, userId: string, id: string): Promise<NotificationRow | null> {
    const [row] = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select()
        .from(notifications)
        .where(and(eq(notifications.id, id), eq(notifications.userId, userId))),
    );
    return row ?? null;
  }

  async countUnread(agencyId: string, userId: string): Promise<number> {
    const [row] = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ total: count() })
        .from(notifications)
        .where(and(eq(notifications.userId, userId), unread)),
    );
    return row?.total ?? 0;
  }

  /** Answers false when the person has no such notice. */
  async markRead(agencyId: string, userId: string, id: string): Promise<boolean> {
    const rows = await withTenant(this.db, agencyId, (tx) =>
      tx
        .update(notifications)
        .set({ readAt: sql`coalesce(${notifications.readAt}, now())` })
        .where(and(eq(notifications.id, id), eq(notifications.userId, userId)))
        .returning({ id: notifications.id }),
    );
    return rows.length > 0;
  }

  /**
   * Answers false when the person has no such notice. If a newer unread
   * notice already gathers its group, this one leaves the group, so the two
   * can't merge into each other.
   */
  async markUnread(agencyId: string, userId: string, id: string): Promise<boolean> {
    const rows = await withTenant(this.db, agencyId, (tx) =>
      tx
        .update(notifications)
        .set({
          readAt: null,
          groupKey: sql`case when exists (
            select 1 from notifications other
            where other.agency_id = ${notifications.agencyId}
              and other.user_id = ${notifications.userId}
              and other.group_key = ${notifications.groupKey}
              and other.read_at is null and other.id <> ${notifications.id}
          ) then null else ${notifications.groupKey} end`,
        })
        .where(and(eq(notifications.id, id), eq(notifications.userId, userId)))
        .returning({ id: notifications.id }),
    );
    return rows.length > 0;
  }

  async readAll(agencyId: string, userId: string, category?: NotificationCategory) {
    await withTenant(this.db, agencyId, (tx) =>
      tx
        .update(notifications)
        .set({ readAt: sql`now()` })
        .where(
          and(
            eq(notifications.userId, userId),
            unread,
            category ? eq(notifications.category, category) : undefined,
          ),
        ),
    );
  }
}
