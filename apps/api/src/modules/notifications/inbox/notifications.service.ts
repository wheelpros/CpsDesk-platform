import { afterCommit } from "@cpsdesk/db";
import { Injectable } from "@nestjs/common";
import type {
  NotificationItem,
  NotificationPage,
  NotificationsQuery,
  ReadAll,
} from "@cpsdesk/contracts";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { notFound, isUuid } from "../../../core/http/not-found";
import { pageFrom } from "../../../core/http/paging";
import type { ShellViewer } from "../../shell/shell-counts";
import { NotificationDelivery } from "../deliver/notification-delivery";
import { NotificationReaders } from "../notification-readers";
import { toNotificationItem } from "./notification-item";
import { NotificationsRepository } from "./notifications.repository";

/** Staff, and a client company's owner, read their own notices. */
@Injectable()
export class NotificationsService {
  constructor(
    private readonly readers: NotificationReaders,
    private readonly notices: NotificationsRepository,
    private readonly delivery: NotificationDelivery,
  ) {}

  async page(
    agencyId: string,
    user: UserRow,
    query: NotificationsQuery,
  ): Promise<NotificationPage> {
    await this.readers.assert(agencyId, user);
    const [{ items, total }, unread] = await Promise.all([
      this.notices.page(agencyId, user.id, query),
      this.notices.countUnread(agencyId, user.id),
    ]);
    return { ...pageFrom(items.map(toNotificationItem), total, query.page), unread };
  }

  /** One of the person's notices, such as the one a push opened. */
  async one(agencyId: string, user: UserRow, id: string): Promise<NotificationItem> {
    await this.readers.assert(agencyId, user);
    const row = isUuid(id) ? await this.notices.find(agencyId, user.id, id) : null;
    if (!row) throw notFound();
    return toNotificationItem(row);
  }

  async setRead(agencyId: string, user: UserRow, id: string, read: boolean): Promise<void> {
    await this.readers.assert(agencyId, user);
    if (!isUuid(id)) throw notFound();
    const found = read
      ? await this.notices.markRead(agencyId, user.id, id)
      : await this.notices.markUnread(agencyId, user.id, id);
    if (!found) throw notFound();
    await afterCommit(() => this.delivery.changed(agencyId, [user.id], false));
  }

  async readAll(agencyId: string, user: UserRow, { category }: ReadAll): Promise<void> {
    await this.readers.assert(agencyId, user);
    await this.notices.readAll(agencyId, user.id, category);
    await afterCommit(() => this.delivery.changed(agencyId, [user.id], false));
  }

  /** The badge: undefined for someone without notifications. */
  async unreadFor(viewer: ShellViewer): Promise<number | undefined> {
    if (!(await this.readers.forShell(viewer))) return undefined;
    return this.notices.countUnread(viewer.agencyId, viewer.user.id);
  }
}
