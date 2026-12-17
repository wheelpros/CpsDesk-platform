import { ConflictException, ForbiddenException, Injectable } from "@nestjs/common";
import type {
  Announcement,
  AnnouncementAudience,
  AnnouncementRecipientOptions,
  AnnouncementSent,
  SendAnnouncement,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import type { UserRow } from "../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../core/http/not-found";
import { StorageService } from "../../core/storage/storage.service";
import { toStoredImage } from "../../core/storage/image/stored-image";
import { NotificationReaders } from "../notifications/notification-readers";
import { AnnouncementsRepository, type AnnouncementRow } from "./announcements.repository";
import { AnnouncementNotifier } from "./notify/announcement-notifier";

const imageUrlOf = (row: AnnouncementRow) =>
  row.imageKey ? `/api/announcements/${row.id}/image` : null;

function toAnnouncement(row: AnnouncementRow): Announcement {
  return {
    id: row.id,
    audience: row.audience,
    title: row.title,
    body: row.body,
    eventDate: row.eventDate,
    imageUrl: imageUrlOf(row),
    sentBy: row.sentByName,
    createdAt: row.createdAt.toISOString(),
  };
}

@Injectable()
export class AnnouncementsService {
  constructor(
    private readonly announcements: AnnouncementsRepository,
    private readonly notifier: AnnouncementNotifier,
    private readonly readers: NotificationReaders,
    private readonly storage: StorageService,
  ) {}

  async recipientOptions(
    agencyId: string,
    sender: UserRow,
    audience: AnnouncementAudience,
  ): Promise<AnnouncementRecipientOptions> {
    const items =
      audience === "team"
        ? await this.announcements.staffOptions(agencyId, sender.id)
        : await this.announcements.clientOptions(agencyId);
    return { items };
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
    const row = await this.announcements.create(agency.id, input, sender, actor);
    const recipients = await this.notifier.sent(agency, row, to);
    return { id: row.id, recipients };
  }

  async one(agencyId: string, viewer: UserRow, id: string): Promise<Announcement> {
    return toAnnouncement(await this.readable(agencyId, viewer, id));
  }

  /** The sender adds the picture straight after sending; it can't be swapped later. */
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

  private async recipientsOf(agencyId: string, sender: UserRow, input: SendAnnouncement) {
    const chosen = input.everyone ? null : input.recipientIds;
    return input.audience === "team"
      ? this.announcements.team(agencyId, sender.id, chosen)
      : this.announcements.clientOwners(agencyId, chosen);
  }

  /** Its sender, or someone it was sent to; anyone else gets the same 404 as for nothing. */
  private async readable(agencyId: string, viewer: UserRow, id: string): Promise<AnnouncementRow> {
    if (!(await this.readers.allows(agencyId, viewer))) throw new ForbiddenException();
    return this.visible(agencyId, viewer.id, id);
  }

  async message(agencyId: string, userId: string, id: string) {
    const { audience, title, body, eventDate, sentBy, createdAt } = toAnnouncement(
      await this.visible(agencyId, userId, id),
    );
    return { id, audience, title, body, eventDate, sentBy, createdAt };
  }

  private async visible(agencyId: string, userId: string, id: string) {
    const row = isUuid(id) ? await this.announcements.find(agencyId, id) : null;
    if (!row) throw notFound();
    const mine = row.sentByUserId === userId;
    if (!mine && !(await this.announcements.received(agencyId, userId, id))) throw notFound();
    return row;
  }
}
