import { Inject, Injectable } from "@nestjs/common";
import type { AgencyRow } from "@cpsdesk/db";
import { APP_CONFIG, webUrlOf, type AppConfig } from "../../../config";
import { agencyNameIn } from "../../../core/auth/account-tokens/agency-name";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { MailService } from "../../../core/mail/mail.service";
import { PreferencesService } from "../../notifications/preferences/preferences.service";
import { NotificationRecorder } from "../../notifications/record/notification-recorder";
import type { AnnouncementRow } from "../announcements.repository";
import { announcementEmail } from "./announcement.email";

/** Puts an announcement in each recipient's notifications, and in their inbox when asked. */
@Injectable()
export class AnnouncementNotifier {
  constructor(
    private readonly notifications: NotificationRecorder,
    private readonly preferences: PreferencesService,
    private readonly mail: MailService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  /** Answers how many people got it in the portal. */
  async sent(agency: AgencyRow, announcement: AnnouncementRow, to: UserRow[]): Promise<number> {
    const reached = await this.notifications.notify(agency.id, {
      type: "announcements.sent",
      targetId: announcement.id,
      params: { title: announcement.title },
      recipientIds: to.map((person) => person.id),
    });
    if (announcement.emailed) await this.email(agency, announcement, to);
    return reached.length;
  }

  private async email(agency: AgencyRow, announcement: AnnouncementRow, to: UserRow[]) {
    const emailed = await this.preferences.wantingEmail(agency.id, to, "announcements");
    const url = webUrlOf(
      this.config,
      agency.subdomain,
      `/notifications?announcement=${announcement.id}`,
    );
    for (const person of emailed) {
      const locale = person.locale ?? agency.defaultLocale;
      this.mail.sendInBackground(
        agency.id,
        announcementEmail({
          locale,
          brand: { name: agencyNameIn(agency, locale), color: agency.brandColor },
          to: person.email,
          title: announcement.title,
          body: announcement.body,
          eventDate: announcement.eventDate,
          sentBy: announcement.sentByName,
          url,
        }),
      );
    }
  }
}
