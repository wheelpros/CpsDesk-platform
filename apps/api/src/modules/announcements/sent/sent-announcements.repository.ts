import { Inject, Injectable } from "@nestjs/common";
import { PAGE_SIZE } from "@cpsdesk/contracts";
import {
  and,
  announcementRecipients,
  announcements,
  count,
  desc,
  eq,
  inArray,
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
import type { RecipientChange } from "../audience/recipient-changes";

export interface ChangedAnnouncement {
  row: AnnouncementRow;
  /** Whoever still has a notice about it. */
  readerIds: string[];
  replacedImageKey: string | null;
}

/** What it says or shows. A change here marks it as edited; a change of people doesn't. */
type Content = Partial<Pick<AnnouncementRow, "title" | "body" | "eventDate" | "imageKey">>;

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

  /** Held until the enclosing transaction ends, so edits of one announcement take turns. */
  lock(agencyId: string, viewer: AnnouncementManager, id: string): Promise<AnnouncementRow> {
    return withTenant(this.db, agencyId, (tx) => locked(tx, viewer, id));
  }

  /** Saves a new text, new people, or both. Call it with the locked row. */
  edit(
    before: AnnouncementRow,
    content: Content | null,
    people: RecipientChange,
    actor: Actor,
  ): Promise<ChangedAnnouncement> {
    return withTenant(this.db, before.agencyId, async (tx) => {
      const lostIds = await movePeople(tx, before, people);
      const changed = await change(tx, actor, before, content, people);
      return { ...changed, readerIds: [...changed.readerIds, ...lostIds] };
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

/** Whoever is removed loses their notice, and with it the announcement. Answers who they are. */
async function movePeople(
  tx: TenantTx,
  { agencyId, id }: AnnouncementRow,
  { added, removed }: RecipientChange,
): Promise<string[]> {
  const lostIds = removed.map((person) => person.userId);
  if (lostIds.length > 0) {
    await tx
      .delete(announcementRecipients)
      .where(
        and(
          eq(announcementRecipients.announcementId, id),
          inArray(announcementRecipients.userId, lostIds),
        ),
      );
    await tx
      .delete(notifications)
      .where(and(noticesOf(id), inArray(notifications.userId, lostIds)));
  }
  if (added.length > 0) {
    await tx
      .insert(announcementRecipients)
      .values(added.map(({ user }) => ({ agencyId, announcementId: id, userId: user.id })));
  }
  return lostIds;
}

const NO_CHANGE = { added: [], removed: [] };

async function change(
  tx: TenantTx,
  actor: Actor,
  before: AnnouncementRow,
  content: Content | null,
  people: Pick<RecipientChange, "added" | "removed"> & { everyone?: boolean } = NO_CHANGE,
): Promise<ChangedAnnouncement> {
  const { added, removed, everyone } = people;
  const [row] = await tx
    .update(announcements)
    .set({
      ...content,
      ...(content && { editedAt: new Date() }),
      everyone,
      recipientCount: Math.max(0, before.recipientCount + added.length - removed.length),
      version: before.version + 1,
    })
    .where(eq(announcements.id, before.id))
    .returning();
  const readerIds = content ? await markEdited(tx, row!) : [];
  await recordAudit(tx, before.agencyId, actor, {
    action: "announcement.updated",
    targetType: "announcement",
    targetId: before.id,
    before: { title: before.title, eventDate: before.eventDate },
    after: {
      title: row!.title,
      eventDate: row!.eventDate,
      ...(added.length > 0 && { recipientsAdded: added.length }),
      ...(removed.length > 0 && { recipientsRemoved: removed.length }),
    },
  });
  const isReplaced = before.imageKey !== row!.imageKey;
  return { row: row!, readerIds, replacedImageKey: isReplaced ? before.imageKey : null };
}

/** The notices people already have show the new title. Answers whose they are. */
async function markEdited(tx: TenantTx, row: AnnouncementRow): Promise<string[]> {
  const shown = JSON.stringify({ title: row.title, edited: 1 });
  const notices = await tx
    .update(notifications)
    .set({ params: sql`${notifications.params} || ${shown}::jsonb` })
    .where(noticesOf(row.id))
    .returning({ userId: notifications.userId });
  return readersOf(notices);
}
