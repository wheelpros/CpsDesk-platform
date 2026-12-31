import { Inject, Injectable } from "@nestjs/common";
import type { AgencyRow } from "@cpsdesk/db";
import { APP_CONFIG, webUrlOf, type AppConfig } from "../../../config";
import { agencyNameIn } from "../../../core/auth/account-tokens/agency-name";
import { MailService } from "../../../core/mail/mail.service";
import { PreferencesService } from "../../notifications/preferences/preferences.service";
import { NotificationRecorder } from "../../notifications/record/notification-recorder";
import { LibraryAudienceRepository } from "../audience/library-audience.repository";
import { shareEmail } from "./share.email";

/**
 * Tells a client's people that files are waiting for them in the portal:
 * everyone gets a notification, and those who want it an email.
 */
@Injectable()
export class ShareNotifier {
  constructor(
    private readonly audience: LibraryAudienceRepository,
    private readonly notifications: NotificationRecorder,
    private readonly preferences: PreferencesService,
    private readonly mail: MailService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async filesShared(agency: AgencyRow, clientAccountId: string, count: number): Promise<void> {
    const people = await this.audience.peopleOf(agency.id, clientAccountId);
    await this.notifications.notify(agency.id, {
      type: "files.shared",
      targetId: clientAccountId,
      params: { count },
      recipientIds: people.map((person) => person.id),
    });
    for (const person of await this.preferences.wantingEmail(agency.id, people, "files")) {
      const locale = person.locale ?? agency.defaultLocale;
      this.mail.sendInBackground(
        agency.id,
        shareEmail({
          locale,
          brand: { name: agencyNameIn(agency, locale), color: agency.brandColor },
          to: person.email,
          count,
          url: webUrlOf(this.config, agency.subdomain, "/documents"),
        }),
      );
    }
  }
}
