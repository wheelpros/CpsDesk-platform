import { Inject, Injectable } from "@nestjs/common";
import {
  activeAgencyById,
  and,
  count,
  inArray,
  notifications,
  sql,
  users,
  withTenant,
  type AgencyRow,
  type Db,
} from "@cpsdesk/db";
import type { Locale } from "@cpsdesk/contracts";
import { DB } from "../../../core/database/database.module";

/** What delivery needs about the people a notice reached. */
@Injectable()
export class DeliveryRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  agency(agencyId: string): Promise<AgencyRow | null> {
    return activeAgencyById(this.db, agencyId);
  }

  async locales(agencyId: string, userIds: readonly string[]): Promise<Map<string, Locale | null>> {
    const rows = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ id: users.id, locale: users.locale })
        .from(users)
        .where(inArray(users.id, [...userIds])),
    );
    return new Map(rows.map((row) => [row.id, row.locale]));
  }

  async unreadCounts(agencyId: string, userIds: readonly string[]): Promise<Map<string, number>> {
    const rows = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ userId: notifications.userId, unread: count() })
        .from(notifications)
        .where(
          and(inArray(notifications.userId, [...userIds]), sql`${notifications.readAt} is null`),
        )
        .groupBy(notifications.userId),
    );
    const counts = new Map(rows.map((row) => [row.userId, row.unread]));
    return new Map(userIds.map((id) => [id, counts.get(id) ?? 0]));
  }
}
