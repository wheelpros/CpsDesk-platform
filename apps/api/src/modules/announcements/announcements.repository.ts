import { Inject, Injectable } from "@nestjs/common";
import type { SendAnnouncement } from "@cpsdesk/contracts";
import {
  and,
  announcements,
  asc,
  clientAccounts,
  eq,
  inArray,
  isNull,
  ne,
  notifications,
  recordAudit,
  users,
  withTenant,
  type Actor,
  type Db,
} from "@cpsdesk/db";
import type { UserRow } from "../../core/auth/sessions/sessions.repository";
import { DB } from "../../core/database/database.module";

export type AnnouncementRow = typeof announcements.$inferSelect;
export interface RecipientOption {
  id: string;
  name: string;
}

const activeStaff = and(eq(users.kind, "staff"), eq(users.status, "active"));

/** Announcements, and the people they can go to. */
@Injectable()
export class AnnouncementsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async create(agencyId: string, input: SendAnnouncement, sender: UserRow, actor: Actor) {
    return withTenant(this.db, agencyId, async (tx) => {
      const [row] = await tx
        .insert(announcements)
        .values({
          agencyId,
          audience: input.audience,
          title: input.title,
          body: input.body,
          eventDate: input.eventDate,
          emailed: input.email,
          sentByUserId: sender.id,
          sentByName: sender.name,
        })
        .returning();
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

  async staffOptions(agencyId: string, exceptUserId: string): Promise<RecipientOption[]> {
    return withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ id: users.id, name: users.name })
        .from(users)
        .where(and(activeStaff, ne(users.id, exceptUserId)))
        .orderBy(asc(users.name)),
    );
  }

  async clientOptions(agencyId: string): Promise<RecipientOption[]> {
    return withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ id: clientAccounts.id, name: clientAccounts.name })
        .from(clientAccounts)
        .innerJoin(users, eq(users.id, clientAccounts.ownerUserId))
        .where(eq(users.status, "active"))
        .orderBy(asc(clientAccounts.name)),
    );
  }

  /** Active staff other than the sender; all of them, or those named. */
  async team(agencyId: string, senderId: string, ids: string[] | null): Promise<UserRow[]> {
    return withTenant(this.db, agencyId, (tx) =>
      tx
        .select()
        .from(users)
        .where(and(activeStaff, ne(users.id, senderId), ids ? inArray(users.id, ids) : undefined)),
    );
  }

  /** The active owners of every client company, or of those named. */
  async clientOwners(agencyId: string, accountIds: string[] | null): Promise<UserRow[]> {
    const rows = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ user: users })
        .from(clientAccounts)
        .innerJoin(users, eq(users.id, clientAccounts.ownerUserId))
        .where(
          and(
            eq(users.status, "active"),
            accountIds ? inArray(clientAccounts.id, accountIds) : undefined,
          ),
        ),
    );
    return rows.map((row) => row.user);
  }
}
