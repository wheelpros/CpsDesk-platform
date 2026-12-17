import { Injectable } from "@nestjs/common";
import { change } from "../../mcp/changes/change";
import { NotificationsService } from "./notifications.service";

@Injectable()
export class NotificationChanges {
  constructor(private readonly notifications: NotificationsService) {}
  tools() {
    return [
      change(
        "mark_notifications_read",
        "Mark your notification by ID or all with all=true and an optional category as read immediately.",
        async ({ agency, user }, { id, category }) => ({
          state: null,
          apply: async () => {
            if (id) await this.notifications.setRead(agency.id, user, id, true);
            else await this.notifications.readAll(agency.id, user, { category });
            return id;
          },
        }),
      ),
    ];
  }
}
