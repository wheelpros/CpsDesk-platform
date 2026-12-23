import { Inject, Injectable } from "@nestjs/common";
import { PAGE_SIZE, type EditAnnouncement } from "@cpsdesk/contracts";
import {
  and,
  announcements,
  count,
  desc,
  eq,
  notifications,
  recordAudit,
  sql,
  withTenant,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { notFound } from "../../../core/http/not-found";
import { offsetOf } from "../../../core/http/paging";
import type { AnnouncementManager } from "../announcement-manager";
import type { AnnouncementRow } from "../announcements.repository";

export interface ChangedAnnouncement {
  row: AnnouncementRow;
  /** Whoever still has a notice about it. */
  readerIds: string[];
  replacedImageKey: string | null;
}

const managedBy = (viewer: AnnouncementManager) =>
  viewer.director ? undefined : eq(announcements.sentByUserId, viewer.id);

const noticesOf = (id: string) =>
  and(eq(notifications.targetType, "announcement"), eq(notifications.targetId, id));

const readersOf = (notices: { userId: string }[]) => notices.map((notice) => notice.userId);

/** Announcements already sent, for the people who may change them. */
@Injectable()
export class SentAnnouncementsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  page(agencyId: string, viewer: AnnouncementManager, page: number) {
    return withTenant(this.db, agencyId, async (tx) => {
      const items = await tx
        .select()
        .from(announcements)
        .where(managedBy(viewer))
        .orderBy(desc(announcements.createdAt), desc(announcements.id))
        .limit(PAGE_SIZE)
        .offset(offsetOf(page));
      const [counted] = await tx
        .select({ total: count() })
        .from(announcements)
        .where(managedBy(viewer));
      return { items, total: counted!.total };
    });
  }

  async find(agencyId: string, viewer: AnnouncementManager, id: string) {
    const [row] = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select()
        .from(announcements)
        .where(and(eq(announcements.id, id), managedBy(viewer))),
    );
    return row ?? null;
  }

  /** Saving it unchanged isn't an edit: nothing is marked and nobody's list reloads. */
  edit(
    agencyId: string,
    viewer: AnnouncementManager,
    id: string,
    input: EditAnnouncement,
    actor: Actor,
  ): Promise<ChangedAnnouncement> {
    return withTenant(this.db, agencyId, async (tx) => {
      const before = await locked(tx, viewer, id);
      const isSame =
        before.title === input.title &&
        before.body === input.body &&
        before.eventDate === input.eventDate;
      if (isSame) return { row: before, readerIds: [], replacedImageKey: null };
      return change(tx, actor, before, input);
    });
  }

  /** Puts a picture on it, or takes its picture off with null. */
  setImage(
    agencyId: string,
    viewer: AnnouncementManager,
    id: string,
    imageKey: string | null,
    actor: Actor,
  ): Promise<ChangedAnnouncement> {
    return withTenant(this.db, agencyId, async (tx) => {
      const before = await locked(tx, viewer, id);
      if (before.imageKey === imageKey) {
        return { row: before, readerIds: [], replacedImageKey: null };
      }
      return change(tx, actor, before, { imageKey });
    });
  }

  /** It goes with every notice about it, so nobody keeps an unread one. */
  delete(agencyId: string, viewer: AnnouncementManager, id: string, actor: Actor) {
    return withTenant(this.db, agencyId, async (tx) => {
      const row = await locked(tx, viewer, id);
      const notices = await tx
        .delete(notifications)
        .where(noticesOf(id))
        .returning({ userId: notifications.userId });
      await tx.delete(announcements).where(eq(announcements.id, id));
      await recordAudit(tx, agencyId, actor, {
        action: "announcement.deleted",
        targetType: "announcement",
        targetId: id,
        label: row.title,
        before: { title: row.title, recipients: row.recipientCount },
      });
      return { imageKey: row.imageKey, readerIds: readersOf(notices) };
    });
  }
}

async function locked(tx: TenantTx, viewer: AnnouncementManager, id: string) {
  const [row] = await tx
    .select()
    .from(announcements)
    .where(and(eq(announcements.id, id), managedBy(viewer)))
    .for("update");
  if (!row) throw notFound();
  return row;
}

async function change(
  tx: TenantTx,
  actor: Actor,
  before: AnnouncementRow,
  values: Partial<EditAnnouncement & Pick<AnnouncementRow, "imageKey">>,
): Promise<ChangedAnnouncement> {
  const [row] = await tx
    .update(announcements)
    .set({ ...values, editedAt: new Date() })
    .where(eq(announcements.id, before.id))
    .returning();
  const shown = JSON.stringify({ title: row!.title, edited: 1 });
  const notices = await tx
    .update(notifications)
    .set({ params: sql`${notifications.params} || ${shown}::jsonb` })
    .where(noticesOf(before.id))
    .returning({ userId: notifications.userId });
  await recordAudit(tx, before.agencyId, actor, {
    action: "announcement.updated",
    targetType: "announcement",
    targetId: before.id,
    before: { title: before.title, eventDate: before.eventDate },
    after: { title: row!.title, eventDate: row!.eventDate },
  });
  const isReplaced = before.imageKey !== row!.imageKey;
  return {
    row: row!,
    readerIds: readersOf(notices),
    replacedImageKey: isReplaced ? before.imageKey : null,
  };
}
