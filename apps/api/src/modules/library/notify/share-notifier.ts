import { Inject, Injectable } from "@nestjs/common";
import type { AgencyRow } from "@cpsdesk/db";
import { APP_CONFIG, webUrlOf, type AppConfig } from "../../../config";
import { agencyNameIn } from "../../../core/auth/account-tokens/agency-name";
import { MailService } from "../../../core/mail/mail.service";
import { LibraryAudienceRepository } from "../audience/library-audience.repository";
import { shareEmail } from "./share.email";

/** Tells a client's people that files are waiting for them in the portal. */
@Injectable()
export class ShareNotifier {
  constructor(
    private readonly audience: LibraryAudienceRepository,
    private readonly mail: MailService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async filesShared(agency: AgencyRow, clientAccountId: string, count: number): Promise<void> {
    for (const person of await this.audience.peopleOf(agency.id, clientAccountId)) {
      const locale = person.locale ?? agency.defaultLocale;
      this.mail.sendInBackground(
        shareEmail({
          locale,
          brand: { name: agencyNameIn(agency, locale), color: agency.brandColor },
          to: person.email,
          count,
          url: webUrlOf(this.config, agency.subdomain, "/files"),
        }),
      );
    }
  }
}
