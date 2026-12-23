import { Inject, Injectable } from "@nestjs/common";
import type { SendAnnouncement } from "@cpsdesk/contracts";
import {
  and,
  announcementRecipients,
  announcements,
  eq,
  isNull,
  notifications,
  recordAudit,
  withTenant,
  withTenantUnit,
  type Actor,
  type Db,
} from "@cpsdesk/db";
import type { UserRow } from "../../core/auth/sessions/sessions.repository";
import { DB } from "../../core/database/database.module";

export type AnnouncementRow = typeof announcements.$inferSelect;

/** Announcements as they are sent and read. */
@Injectable()
export class AnnouncementsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** What run writes is saved together, and alerts wait until it is. */
  atomically<T>(agencyId: string, run: () => Promise<T>): Promise<T> {
    return withTenantUnit(this.db, agencyId, run);
  }

  async create(
    agencyId: string,
    input: SendAnnouncement,
    recipientIds: string[],
    sender: UserRow,
    actor: Actor,
  ) {
    return withTenant(this.db, agencyId, async (tx) => {
      const [row] = await tx
        .insert(announcements)
        .values({
          agencyId,
          audience: input.audience,
          everyone: input.everyone,
          title: input.title,
          body: input.body,
          eventDate: input.eventDate,
          emailed: input.email,
          sentByUserId: sender.id,
          sentByName: sender.name,
        })
        .returning();
      await tx
        .insert(announcementRecipients)
        .values(recipientIds.map((userId) => ({ agencyId, announcementId: row!.id, userId })));
      await recordAudit(tx, agencyId, actor, {
        action: "announcement.sent",
        targetType: "announcement",
        targetId: row!.id,
        after: { audience: input.audience, title: input.title, everyone: input.everyone },
      });
      return row!;
    });
  }

  /** Kept with the announcement, because its notices are cleared in time. */
  async saveReach(agencyId: string, id: string, recipientCount: number): Promise<void> {
    await withTenant(this.db, agencyId, (tx) =>
      tx.update(announcements).set({ recipientCount }).where(eq(announcements.id, id)),
    );
  }

  async find(agencyId: string, id: string): Promise<AnnouncementRow | null> {
    const [row] = await withTenant(this.db, agencyId, (tx) =>
      tx.select().from(announcements).where(eq(announcements.id, id)),
    );
    return row ?? null;
  }

  /** Whether the person was sent it: a notice of theirs points at it. */
  async received(agencyId: string, userId: string, id: string): Promise<boolean> {
    const [row] = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ id: notifications.id })
        .from(notifications)
        .where(
          and(
            eq(notifications.userId, userId),
            eq(notifications.targetType, "announcement"),
            eq(notifications.targetId, id),
          ),
        )
        .limit(1),
    );
    return row !== undefined;
  }

  /** Sets the picture once; answers false when it already has one. */
  async attachImage(agencyId: string, id: string, imageKey: string): Promise<boolean> {
    const rows = await withTenant(this.db, agencyId, (tx) =>
      tx
        .update(announcements)
        .set({ imageKey })
        .where(and(eq(announcements.id, id), isNull(announcements.imageKey)))
        .returning({ id: announcements.id }),
    );
    return rows.length > 0;
  }
}
