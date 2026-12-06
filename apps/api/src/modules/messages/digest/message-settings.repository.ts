import { Inject, Injectable } from "@nestjs/common";
import {
  agencies,
  eq,
  messageSettings,
  and,
  withTenant,
  type AgencyRow,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";

export interface DigestSettings {
  emailUnread: boolean;
  lastEmailedAt: Date | null;
  lastSeenAt: Date | null;
}

/** No row means the defaults: unread emails on, never emailed. */
const DEFAULTS: DigestSettings = { emailUnread: true, lastEmailedAt: null, lastSeenAt: null };

@Injectable()
export class MessageSettingsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async of(agencyId: string, userId: string): Promise<DigestSettings> {
    const [row] = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({
          emailUnread: messageSettings.emailUnread,
          lastEmailedAt: messageSettings.lastEmailedAt,
          lastSeenAt: messageSettings.lastSeenAt,
        })
        .from(messageSettings)
        .where(and(eq(messageSettings.agencyId, agencyId), eq(messageSettings.userId, userId))),
    );
    return row ?? DEFAULTS;
  }

  async save(
    agencyId: string,
    userId: string,
    change: Partial<Pick<DigestSettings, "emailUnread" | "lastEmailedAt">>,
  ): Promise<void> {
    await withTenant(this.db, agencyId, (tx) =>
      tx
        .insert(messageSettings)
        .values({ agencyId, userId, ...change })
        .onConflictDoUpdate({
          target: [messageSettings.agencyId, messageSettings.userId],
          set: change,
        }),
    );
  }

  /** The agency an email goes out in the name of. */
  async agency(agencyId: string): Promise<AgencyRow | null> {
    const [row] = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({
          id: agencies.id,
          subdomain: agencies.subdomain,
          name: agencies.name,
          nameAr: agencies.nameAr,
          defaultLocale: agencies.defaultLocale,
          timeZone: agencies.timeZone,
          brandColor: agencies.brandColor,
        })
        .from(agencies)
        .where(eq(agencies.id, agencyId)),
    );
    return row ?? null;
  }
}
