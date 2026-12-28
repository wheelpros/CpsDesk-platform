import { ConflictException, Injectable } from "@nestjs/common";
import type { DemoLink } from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import { MailService } from "../../../../core/mail/mail.service";
import { demoLinkEmail } from "./demo-link.email";

/** Emails a visitor their personal link. */
@Injectable()
export class DemoLinkMailer {
  constructor(private readonly mail: MailService) {}

  /** Waits for the mail server, so the desk knows at once whether to send the link another way. */
  async send(agency: AgencyRow, to: string, link: DemoLink, url: string): Promise<void> {
    const brand = { name: agency.name, color: agency.brandColor };
    const letter = demoLinkEmail({ brand, to, link, url, timeZone: agency.timeZone });
    if (!(await this.mail.sendNow(agency.id, letter))) throw notSent();
  }
}

/** Not a 5xx: the page can say what to do instead. */
const notSent = () =>
  new ConflictException({ code: "email_not_sent", message: "The email couldn't be sent" });
