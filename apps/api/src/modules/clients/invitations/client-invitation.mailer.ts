import { Inject, Injectable } from "@nestjs/common";
import type { Locale } from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import { APP_CONFIG, webUrlOf, type AppConfig } from "../../../config";
import { agencyNameIn } from "../../../core/auth/account-tokens/agency-name";
import { invitationEmail } from "../../../core/auth/account-tokens/invitation.email";
import { MailService } from "../../../core/mail/mail.service";

export interface InvitationLetter {
  to: { email: string; name: string; locale: Locale | null };
  inviter: string;
  token: string;
  days: number;
}

/** Emails a client person their link to the accept-invitation page. */
@Injectable()
export class ClientInvitationMailer {
  constructor(
    private readonly mail: MailService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  send(agency: AgencyRow, letter: InvitationLetter): void {
    this.mail.sendInBackground(
      invitationEmail({
        locale: letter.to.locale ?? agency.defaultLocale,
        brand: { name: agencyNameIn(agency, letter.to.locale), color: agency.brandColor },
        to: { email: letter.to.email, name: letter.to.name },
        inviter: letter.inviter,
        // In the fragment, so the secret never reaches a server log or a Referer header.
        url: webUrlOf(this.config, agency.subdomain, `/accept-invitation#token=${letter.token}`),
        days: letter.days,
      }),
    );
  }
}
