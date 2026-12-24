import { Injectable } from "@nestjs/common";
import { change, requireChange } from "../mcp/changes/change";
import { NotificationsService } from "./inbox/notifications.service";
import { PreferencesService } from "./preferences/preferences.service";

@Injectable()
export class NotificationSettingsChanges {
  constructor(
    private readonly notifications: NotificationsService,
    private readonly preferences: PreferencesService,
  ) {}

  tools() {
    return [this.markUnread(), this.setPreferences()];
  }

  private markUnread() {
    return change(
      "mark_notification_unread",
      "Mark one of your notifications unread again.",
      async ({ agency, user }, { id }) => {
        const notice = await this.notifications.one(agency.id, user, id);
        requireChange(notice.read);
        return {
          state: notice.read,
          about: { category: notice.category, sent: notice.createdAt },
          apply: async () => {
            await this.notifications.setRead(agency.id, user, id, false);
            return id;
          },
        };
      },
    );
  }

  private setPreferences() {
    return change(
      "set_notification_preferences",
      "Choose which notification categories reach you by email or push, and the sound. Categories left out stay as they are.",
      async ({ agency, user }, input) => {
        const current = await this.preferences.get(agency.id, user);
        const offered = new Set(current.categories.map(({ category }) => category));
        const { categories = [], sound = current.sound } = input;
        requireChange(categories.length || input.sound !== undefined);
        requireChange(categories.every(({ category }) => offered.has(category)));
        return {
          state: current,
          apply: async () => {
            await this.preferences.save(agency.id, user, { categories, sound });
            return user.id;
          },
        };
      },
    );
  }
}
