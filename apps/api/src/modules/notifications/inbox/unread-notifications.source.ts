import { Injectable } from "@nestjs/common";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import type { ShellCountSource } from "../../shell/shell-counts";
import { NotificationsService } from "./notifications.service";

/** The Notifications badge: the person's unread notices. */
@Injectable()
export class UnreadNotificationsSource implements ShellCountSource {
  readonly key = "notifications";

  constructor(private readonly notifications: NotificationsService) {}

  count(agencyId: string, user: UserRow): Promise<number | undefined> {
    return this.notifications.unreadFor(agencyId, user);
  }
}
