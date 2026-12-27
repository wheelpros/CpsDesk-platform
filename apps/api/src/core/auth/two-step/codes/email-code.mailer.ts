import { Injectable } from "@nestjs/common";
import type { AgencyRow } from "@cpsdesk/db";
import { renderEmail } from "../../../mail/email-layout";
import { MailService } from "../../../mail/mail.service";
import { agencyNameIn } from "../../account-tokens/agency-name";
import type { UserRow } from "../../sessions/sessions.repository";
import { EMAIL_CODE_COPY } from "./email-code.copy";

/** Emails a two-step code. The subject leaves the code out: subjects reach lock screens and logs. */
@Injectable()
export class EmailCodeMailer {
  constructor(private readonly mail: MailService) {}

  send(agency: AgencyRow, user: UserRow, code: string, minutes: number): void {
    const locale = user.locale ?? agency.defaultLocale;
    const copy = EMAIL_CODE_COPY[locale];
    const brand = { name: agencyNameIn(agency, user.locale), color: agency.brandColor };
    const { html, text } = renderEmail({
      locale,
      brand,
      heading: copy.subject,
      paragraphs: copy.body(user.name),
      code,
      closing: [copy.footnote(minutes), copy.notYou],
    });
    this.mail.sendInBackground(agency.id, {
      fromName: brand.name,
      to: user.email,
      subject: copy.subject,
      html,
      text,
      locale,
    });
  }
}
