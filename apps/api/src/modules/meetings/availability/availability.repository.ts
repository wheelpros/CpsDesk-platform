import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  asc,
  eq,
  inArray,
  recordAudit,
  sql,
  staffAvailability,
  staffTimeOff,
  withTenant,
  type Actor,
  type Db,
} from "@cpsdesk/db";
import type { SaveAvailability } from "@cpsdesk/contracts";
import { DB } from "../../../core/database/database.module";

export type AvailabilityRow = typeof staffAvailability.$inferSelect;
export type TimeOffRow = typeof staffTimeOff.$inferSelect;

@Injectable()
export class AvailabilityRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async of(agencyId: string, userId: string) {
    const [found] = await this.ofMany(agencyId, [userId]);
    return found ?? null;
  }

  /** Saved hours and days off for each of these staff who has saved them. */
  async ofMany(agencyId: string, userIds: string[]) {
    if (userIds.length === 0) return [];
    return withTenant(this.db, agencyId, async (tx) => {
      const hours = await tx
        .select()
        .from(staffAvailability)
        .where(inArray(staffAvailability.userId, userIds));
      const off = await tx
        .select()
        .from(staffTimeOff)
        .where(inArray(staffTimeOff.userId, userIds))
        .orderBy(asc(staffTimeOff.dateFrom));
      return hours.map((row) => ({
        hours: row,
        timeOff: off.filter((o) => o.userId === row.userId),
      }));
    });
  }

  /** Saves the hours and replaces the days off in one go. */
  async save(agencyId: string, userId: string, input: SaveAvailability, actor: Actor) {
    const { timeOff, ...hours } = input;
    await withTenant(this.db, agencyId, async (tx) => {
      await tx
        .insert(staffAvailability)
        .values({ agencyId, userId, ...hours })
        .onConflictDoUpdate({
          target: [staffAvailability.agencyId, staffAvailability.userId],
          set: { ...hours, updatedAt: sql`now()` },
        });
      await tx.delete(staffTimeOff).where(and(eq(staffTimeOff.userId, userId)));
      if (timeOff.length) {
        await tx.insert(staffTimeOff).values(timeOff.map((off) => ({ agencyId, userId, ...off })));
      }
      await recordAudit(tx, agencyId, actor, {
        action: "availability.save",
        targetType: "user",
        targetId: userId,
        after: { ...hours, timeOff: timeOff.length },
      });
    });
  }
}
