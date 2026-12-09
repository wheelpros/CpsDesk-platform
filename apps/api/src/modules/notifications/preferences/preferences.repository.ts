import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  eq,
  inArray,
  notificationPreferences,
  notificationSettings,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import type { NotificationCategory, NotificationPreferencesInput } from "@cpsdesk/contracts";
import { DB } from "../../../core/database/database.module";

export type StoredChannels = typeof notificationPreferences.$inferSelect;

/** What people chose; no row means the category's defaults. */
@Injectable()
export class PreferencesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async of(agencyId: string, userId: string) {
    return withTenant(this.db, agencyId, async (tx) => {
      const categories = await tx
        .select()
        .from(notificationPreferences)
        .where(eq(notificationPreferences.userId, userId));
      const [settings] = await tx
        .select()
        .from(notificationSettings)
        .where(eq(notificationSettings.userId, userId));
      return { categories, sound: settings?.sound };
    });
  }

  /** Each listed person's choice for one category, where they made one. */
  async forCategory(
    agencyId: string,
    userIds: readonly string[],
    category: NotificationCategory,
  ): Promise<StoredChannels[]> {
    if (userIds.length === 0) return [];
    return withTenant(this.db, agencyId, (tx) =>
      tx
        .select()
        .from(notificationPreferences)
        .where(
          and(
            inArray(notificationPreferences.userId, [...userIds]),
            eq(notificationPreferences.category, category),
          ),
        ),
    );
  }

  async save(agencyId: string, userId: string, input: NotificationPreferencesInput) {
    await withTenant(this.db, agencyId, async (tx) => {
      for (const { category, email, push } of input.categories) {
        await tx
          .insert(notificationPreferences)
          .values({ agencyId, userId, category, email, push })
          .onConflictDoUpdate({
            target: [
              notificationPreferences.agencyId,
              notificationPreferences.userId,
              notificationPreferences.category,
            ],
            set: { email, push },
          });
      }
      await tx
        .insert(notificationSettings)
        .values({ agencyId, userId, sound: input.sound })
        .onConflictDoUpdate({
          target: [notificationSettings.agencyId, notificationSettings.userId],
          set: { sound: input.sound },
        });
    });
  }
}
