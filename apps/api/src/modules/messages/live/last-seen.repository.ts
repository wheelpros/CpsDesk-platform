import { Inject, Injectable } from "@nestjs/common";
import { and, eq, messageSettings, withTenant, type Db } from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";

@Injectable()
export class LastSeenRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async touch(agencyId: string, userId: string): Promise<Date> {
    const at = new Date();
    await withTenant(this.db, agencyId, (tx) =>
      tx
        .insert(messageSettings)
        .values({ agencyId, userId, lastSeenAt: at })
        .onConflictDoUpdate({
          target: [messageSettings.agencyId, messageSettings.userId],
          set: { lastSeenAt: at },
        }),
    );
    return at;
  }

  async of(agencyId: string, userId: string): Promise<Date | null> {
    const [row] = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ at: messageSettings.lastSeenAt })
        .from(messageSettings)
        .where(and(eq(messageSettings.agencyId, agencyId), eq(messageSettings.userId, userId))),
    );
    return row?.at ?? null;
  }
}
