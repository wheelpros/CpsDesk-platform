import { Inject, Injectable } from "@nestjs/common";
import type { Locale } from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import { APP_CONFIG, webUrlOf, type AppConfig } from "../../../../config";
import { hashToken } from "../../tokens";
import { agencyNameIn } from "../agency-name";
import { invitationEmail } from "./invitation.email";
import { MailService } from "../../../mail/mail.service";

export interface InvitationLetter {
  to: { email: string; name: string; locale: Locale | null };
  /** Null when the platform itself invites an agency's first Director. */
  inviter: string | null;
  token: string;
  days: number;
}

/** Emails someone their link to the accept-invitation page: staff, clients and their teammates. */
@Injectable()
export class InvitationMailer {
  constructor(
    private readonly mail: MailService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  send(agency: AgencyRow, letter: InvitationLetter): void {
    this.mail.sendInBackground(
      agency.id,
      invitationEmail({
        locale: letter.to.locale ?? agency.defaultLocale,
        brand: { name: agencyNameIn(agency, letter.to.locale), color: agency.brandColor },
        to: { email: letter.to.email, name: letter.to.name },
        inviter: letter.inviter,
        // In the fragment, so the secret never reaches a server log or a Referer header.
        url: webUrlOf(this.config, agency.subdomain, `/accept-invitation#token=${letter.token}`),
        days: letter.days,
      }),
      { agencyId: agency.id, tokenHash: hashToken(letter.token) },
    );
  }
}
