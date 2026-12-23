import { ConflictException, ForbiddenException, Injectable } from "@nestjs/common";
import type {
  Announcement,
  AnnouncementAudience,
  AnnouncementRecipientOptions,
  AnnouncementSent,
  OpenedAnnouncement,
  SendAnnouncement,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import type { UserRow } from "../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../core/http/not-found";
import { PermissionService } from "../../core/permissions/permission.service";
import { StorageService } from "../../core/storage/storage.service";
import { toStoredImage } from "../../core/storage/image/stored-image";
import { NotificationReaders } from "../notifications/notification-readers";
import { managerOf, manages, type AnnouncementManager } from "./announcement-manager";
import { toAnnouncement } from "./announcement-view";
import { AnnouncementsRepository, type AnnouncementRow } from "./announcements.repository";
import { AnnouncementAudienceRepository } from "./audience/announcement-audience.repository";
import { AnnouncementNotifier } from "./notify/announcement-notifier";

@Injectable()
export class AnnouncementsService {
  constructor(
    private readonly announcements: AnnouncementsRepository,
    private readonly audience: AnnouncementAudienceRepository,
    private readonly permissions: PermissionService,
    private readonly notifier: AnnouncementNotifier,
    private readonly readers: NotificationReaders,
    private readonly storage: StorageService,
  ) {}

  async recipientOptions(
    agencyId: string,
    sender: UserRow,
    audience: AnnouncementAudience,
  ): Promise<AnnouncementRecipientOptions> {
    const members = await this.audience.members(agencyId, { audience, senderId: sender.id });
    return { items: members.map(({ id, name }) => ({ id, name })) };
  }

  /** Saves it, then reaches everyone it is for. Nobody left to reach is refused before saving. */
  async send(
    agency: AgencyRow,
    sender: UserRow,
    input: SendAnnouncement,
    actor: Actor,
  ): Promise<AnnouncementSent> {
    const to = await this.recipientsOf(agency.id, sender, input);
    if (to.length === 0) throw new ConflictException("Nobody to send this to");
    const people = to.map((member) => member.user);
    return this.announcements.atomically(agency.id, async () => {
      const ids = people.map((person) => person.id);
      const row = await this.announcements.create(agency.id, input, ids, sender, actor);
      const recipients = await this.notifier.sent(agency, row, people);
      await this.announcements.saveReach(agency.id, row.id, recipients);
      return { id: row.id, recipients };
    });
  }

  async one(agencyId: string, viewer: UserRow, id: string): Promise<OpenedAnnouncement> {
    const row = await this.readable(agencyId, viewer, id);
    const canManage =
      manages(managerOf(viewer), row.sentByUserId) &&
      (await this.permissions.can(agencyId, viewer, "announcements.send"));
    return { ...toAnnouncement(row), canManage };
  }

  /** The sender adds the picture straight after sending. Later it is changed by editing. */
  async attachImage(
    agencyId: string,
    sender: UserRow,
    id: string,
    upload: Buffer,
  ): Promise<Announcement> {
    const row = isUuid(id) ? await this.announcements.find(agencyId, id) : null;
    if (!row || row.sentByUserId !== sender.id) throw notFound();
    if (row.imageKey) throw new ConflictException("This announcement already has a picture");
    const image = await toStoredImage(upload);
    const stored = await this.storage.put(
      agencyId,
      "announcements",
      image.content,
      image.contentType,
    );
    if (!(await this.announcements.attachImage(agencyId, id, stored.key))) {
      await this.storage.removeQuietly([stored.key]);
      throw new ConflictException("This announcement already has a picture");
    }
    return toAnnouncement({ ...row, imageKey: stored.key });
  }

  async image(agencyId: string, viewer: UserRow, id: string): Promise<Buffer> {
    const row = await this.readable(agencyId, viewer, id);
    const bytes = row.imageKey ? await this.storage.read(row.imageKey) : null;
    if (!bytes) throw notFound();
    return bytes;
  }

  recipientsOf(agencyId: string, sender: UserRow, input: SendAnnouncement) {
    const ids = input.everyone ? undefined : input.recipientIds;
    return this.audience.members(agencyId, { ...input, senderId: sender.id }, ids);
  }

  /** Who may manage it, or was sent it; anyone else gets the same 404 as for nothing. */
  private async readable(agencyId: string, viewer: UserRow, id: string): Promise<AnnouncementRow> {
    if (!(await this.readers.allows(agencyId, viewer))) throw new ForbiddenException();
    return this.visible(agencyId, managerOf(viewer), id);
  }

  async message(agencyId: string, viewer: AnnouncementManager, id: string) {
    const { title, body, eventDate, sentBy } = toAnnouncement(
      await this.visible(agencyId, viewer, id),
    );
    return { title, body, eventDate, sentBy };
  }

  private async visible(agencyId: string, viewer: AnnouncementManager, id: string) {
    const row = isUuid(id) ? await this.announcements.find(agencyId, id) : null;
    if (!row) throw notFound();
    if (manages(viewer, row.sentByUserId)) return row;
    if (!(await this.announcements.received(agencyId, viewer.id, id))) throw notFound();
    return row;
  }
}
