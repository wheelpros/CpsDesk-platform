import { Injectable } from "@nestjs/common";
import type {
  AnnouncementRecipients,
  EditAnnouncement,
  ManagedAnnouncement,
  ManagedAnnouncementDetail,
  SentAnnouncementsPage,
} from "@cpsdesk/contracts";
import { afterCommit, type Actor, type AgencyRow } from "@cpsdesk/db";
import { isUuid, notFound } from "../../../core/http/not-found";
import { pageFrom } from "../../../core/http/paging";
import { toStoredImage } from "../../../core/storage/image/stored-image";
import { StorageService } from "../../../core/storage/storage.service";
import { NotificationRecorder } from "../../notifications/record/notification-recorder";
import { announcementChanged } from "../announcement-errors";
import type { AnnouncementManager } from "../announcement-manager";
import { toManaged } from "../announcement-view";
import { AnnouncementsRepository, type AnnouncementRow } from "../announcements.repository";
import { AnnouncementAudienceRepository } from "../audience/announcement-audience.repository";
import { audienceOf, RecipientChanges, type RecipientChange } from "../audience/recipient-changes";
import { AnnouncementNotifier } from "../notify/announcement-notifier";
import {
  SentAnnouncementsRepository,
  type ChangedAnnouncement,
} from "./sent-announcements.repository";

/**
 * Looking after announcements already sent. Changing one updates the notices
 * people have, and alerts only those it is newly sent to: emails and phone
 * alerts that went out can't be recalled.
 */
@Injectable()
export class SentAnnouncementsService {
  constructor(
    private readonly announcements: AnnouncementsRepository,
    private readonly sent: SentAnnouncementsRepository,
    private readonly audience: AnnouncementAudienceRepository,
    private readonly recipients: RecipientChanges,
    private readonly notifier: AnnouncementNotifier,
    private readonly notifications: NotificationRecorder,
    private readonly storage: StorageService,
  ) {}

  async page(
    agencyId: string,
    viewer: AnnouncementManager,
    page: number,
  ): Promise<SentAnnouncementsPage> {
    const { items, total } = await this.sent.page(agencyId, viewer, page);
    return pageFrom(items.map(toManaged), total, page);
  }

  async one(agencyId: string, viewer: AnnouncementManager, id: string) {
    return toManaged(await this.managed(agencyId, viewer, id));
  }

  /** With who has it, and who else it could go to. */
  async detail(
    agencyId: string,
    viewer: AnnouncementManager,
    id: string,
  ): Promise<ManagedAnnouncementDetail> {
    const row = await this.managed(agencyId, viewer, id);
    const [listed, members] = await Promise.all([
      this.audience.listed(agencyId, row),
      this.audience.members(agencyId, audienceOf(row)),
    ]);
    const people = new Map(listed.map((person) => [person.id, person.name]));
    return {
      ...toManaged(row),
      everyone: row.everyone,
      peopleComplete: row.recipientsComplete,
      people: [...people].map(([personId, name]) => ({ id: personId, name })),
      addable: members
        .filter((member) => !people.has(member.id))
        .map((member) => ({ id: member.id, name: member.name })),
    };
  }

  /** Who an edit would send it to and take it from, before anything is saved. */
  async previewPeople(
    agencyId: string,
    viewer: AnnouncementManager,
    id: string,
    wanted: AnnouncementRecipients | undefined,
  ): Promise<RecipientChange> {
    return this.recipients.plan(agencyId, await this.managed(agencyId, viewer, id), wanted);
  }

  /**
   * Saving it unchanged isn't an edit, which also makes a retried save safe:
   * the people it added are already listed, so nobody is alerted twice.
   */
  async edit(
    agency: AgencyRow,
    viewer: AnnouncementManager,
    id: string,
    { version, recipients, title, body, eventDate }: EditAnnouncement,
    actor: Actor,
  ): Promise<ManagedAnnouncement> {
    if (!isUuid(id)) throw notFound();
    return this.announcements.atomically(agency.id, async () => {
      const before = await this.sent.lock(agency.id, viewer, id);
      const people = await this.recipients.plan(agency.id, before, recipients);
      const content = { title, body, eventDate };
      const newContent = isSameContent(before, content) ? null : content;
      if (!newContent && !movesPeople(before, people)) return toManaged(before);
      if (before.version !== version) throw announcementChanged();
      const change = await this.sent.edit(before, newContent, people, actor);
      if (people.added.length > 0) {
        await this.notifier.sent(
          agency,
          change.row,
          people.added.map((member) => member.user),
        );
      }
      return this.changed(agency.id, change);
    });
  }

  async setImage(
    agencyId: string,
    viewer: AnnouncementManager,
    id: string,
    upload: Buffer,
    actor: Actor,
  ): Promise<ManagedAnnouncement> {
    await this.one(agencyId, viewer, id);
    const image = await toStoredImage(upload);
    const { key } = await this.storage.put(
      agencyId,
      "announcements",
      image.content,
      image.contentType,
    );
    try {
      return this.changed(agencyId, await this.sent.setImage(agencyId, viewer, id, key, actor));
    } catch (error) {
      await this.storage.removeQuietly([key]);
      throw error;
    }
  }

  async removeImage(
    agencyId: string,
    viewer: AnnouncementManager,
    id: string,
    actor: Actor,
  ): Promise<ManagedAnnouncement> {
    if (!isUuid(id)) throw notFound();
    return this.changed(agencyId, await this.sent.setImage(agencyId, viewer, id, null, actor));
  }

  async delete(
    agencyId: string,
    viewer: AnnouncementManager,
    id: string,
    actor: Actor,
  ): Promise<void> {
    if (!isUuid(id)) throw notFound();
    const { imageKey, readerIds } = await this.sent.delete(agencyId, viewer, id, actor);
    await this.settle(agencyId, readerIds, imageKey);
  }

  private async managed(agencyId: string, viewer: AnnouncementManager, id: string) {
    const row = isUuid(id) ? await this.sent.find(agencyId, viewer, id) : null;
    if (!row) throw notFound();
    return row;
  }

  private async changed(agencyId: string, change: ChangedAnnouncement) {
    await this.settle(agencyId, change.readerIds, change.replacedImageKey);
    return toManaged(change.row);
  }

  private settle(agencyId: string, readerIds: string[], imageKey: string | null) {
    return afterCommit(async () => {
      if (imageKey) await this.storage.removeQuietly([imageKey]);
      this.notifications.refreshInBackground(agencyId, readerIds);
    });
  }
}

const isSameContent = (
  row: AnnouncementRow,
  content: Pick<EditAnnouncement, "title" | "body" | "eventDate">,
) =>
  row.title === content.title && row.body === content.body && row.eventDate === content.eventDate;

const movesPeople = (row: AnnouncementRow, { everyone, added, removed }: RecipientChange) =>
  everyone !== row.everyone || added.length > 0 || removed.length > 0;
