import { Inject, Injectable } from "@nestjs/common";
import type { AgencyRow } from "@cpsdesk/db";
import { APP_CONFIG, webUrlOf, type AppConfig } from "../../../config";
import { MailService } from "../../mail/mail.service";
import { agencyNameIn } from "../account-tokens/agency-name";
import { describeBrowser } from "../devices/describe-browser";
import type { UserRow } from "../sessions/sessions.repository";
import type { SecurityEvent } from "./security-email.copy";
import { securityEmail } from "./security.email";

/** Tells people about changes to their account they would want to know weren't theirs. */
@Injectable()
export class SecurityMailer {
  constructor(
    private readonly mail: MailService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  /** Leave the browser out when someone else made the change. */
  send(agency: AgencyRow, user: UserRow, event: SecurityEvent, userAgent?: string | null): void {
    // A demo site's accounts are shared, so every visitor would be a stranger to them.
    if (this.config.DEMO_MODE) return;
    this.mail.sendInBackground(
      agency.id,
      securityEmail({
        event,
        locale: user.locale ?? agency.defaultLocale,
        brand: { name: agencyNameIn(agency, user.locale), color: agency.brandColor },
        to: { email: user.email, name: user.name },
        at: new Date(),
        timeZone: agency.timeZone,
        browser: userAgent === undefined ? null : describeBrowser(userAgent),
        url: webUrlOf(this.config, agency.subdomain, "/forgot-password"),
      }),
    );
  }
}
