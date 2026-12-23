import { Injectable } from "@nestjs/common";
import type {
  EditAnnouncement,
  ManagedAnnouncement,
  SentAnnouncementsPage,
} from "@cpsdesk/contracts";
import { afterCommit, type Actor } from "@cpsdesk/db";
import { isUuid, notFound } from "../../../core/http/not-found";
import { pageFrom } from "../../../core/http/paging";
import { toStoredImage } from "../../../core/storage/image/stored-image";
import { StorageService } from "../../../core/storage/storage.service";
import { NotificationRecorder } from "../../notifications/record/notification-recorder";
import type { AnnouncementManager } from "../announcement-manager";
import { toManaged } from "../announcement-view";
import {
  SentAnnouncementsRepository,
  type ChangedAnnouncement,
} from "./sent-announcements.repository";

/**
 * Looking after announcements already sent. Changing one updates the notices
 * people have, without alerting anyone again: emails and phone alerts that
 * went out can't be recalled.
 */
@Injectable()
export class SentAnnouncementsService {
  constructor(
    private readonly sent: SentAnnouncementsRepository,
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
    const row = isUuid(id) ? await this.sent.find(agencyId, viewer, id) : null;
    if (!row) throw notFound();
    return toManaged(row);
  }

  async edit(
    agencyId: string,
    viewer: AnnouncementManager,
    id: string,
    input: EditAnnouncement,
    actor: Actor,
  ): Promise<ManagedAnnouncement> {
    if (!isUuid(id)) throw notFound();
    return this.changed(agencyId, await this.sent.edit(agencyId, viewer, id, input, actor));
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
