import { Inject, Injectable } from "@nestjs/common";
import { activeAgencyIds, notifications, sql, withTenant, type Db } from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";

/** Read notices go after 90 days, every notice after a year. */
const READ_DAYS = 90;
const ALL_DAYS = 365;

@Injectable()
export class RetentionRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  agencyIds(): Promise<string[]> {
    return activeAgencyIds(this.db);
  }

  async removeOld(agencyId: string): Promise<void> {
    await withTenant(this.db, agencyId, (tx) =>
      tx.delete(notifications).where(
        sql`(${notifications.readAt} < now() - make_interval(days => ${READ_DAYS}))
            or ${notifications.createdAt} < now() - make_interval(days => ${ALL_DAYS})`,
      ),
    );
  }
}
