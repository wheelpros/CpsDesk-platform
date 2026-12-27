import { Inject, Injectable } from "@nestjs/common";
import type { AgencyRow } from "@cpsdesk/db";
import { APP_CONFIG, webUrlOf, type AppConfig } from "../../../config";
import { agencyNameIn } from "../../../core/auth/account-tokens/agency-name";
import { MailService } from "../../../core/mail/mail.service";
import { PreferencesService } from "../../notifications/preferences/preferences.service";
import { NotificationRecorder } from "../../notifications/record/notification-recorder";
import { leadEmail } from "./lead.email";
import { LeadRecipientRepository } from "./lead-recipient.repository";

export interface NewLead {
  id: string;
  name: string;
  inquiry: { id: string; title: string; ownerUserId: string };
}

/** Tells the inquiry's owner about each new lead: a notification, and an email if they want it. */
@Injectable()
export class LeadNotifier {
  constructor(
    private readonly recipients: LeadRecipientRepository,
    private readonly notifications: NotificationRecorder,
    private readonly preferences: PreferencesService,
    private readonly mail: MailService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async arrived(agency: AgencyRow, lead: NewLead): Promise<void> {
    const owner = await this.recipients.ownerOf(agency.id, lead.inquiry.ownerUserId);
    if (!owner) return;
    await this.notifications.notify(agency.id, {
      type: "leads.new",
      targetId: lead.id,
      params: { inquiry: lead.inquiry.title, name: lead.name, inquiryId: lead.inquiry.id },
      recipientIds: [owner.id],
    });
    const [emailed] = await this.preferences.wantingEmail(agency.id, [owner], "leads");
    if (!emailed) return;
    const locale = owner.locale ?? agency.defaultLocale;
    const path = `/inquiries/${lead.inquiry.id}?lead=${lead.id}`;
    this.mail.sendInBackground(
      agency.id,
      leadEmail({
        locale,
        brand: { name: agencyNameIn(agency, locale), color: agency.brandColor },
        to: owner.email,
        title: lead.inquiry.title,
        name: lead.name,
        url: webUrlOf(this.config, agency.subdomain, path),
      }),
    );
  }
}
