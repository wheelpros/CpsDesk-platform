import { ConflictException, Injectable } from "@nestjs/common";
import {
  INQUIRY_MIN_FILL_MS,
  inquirySlugSchema,
  type PublicInquiry,
  type PublicLead,
  type PublicLeadReceipt,
} from "@cpsdesk/contracts";
import { afterCommit, type AgencyRow } from "@cpsdesk/db";
import { notFound } from "../../../core/http/not-found";
import { LeadNotifier } from "../notify/lead-notifier";
import { checkLead, type CheckedLead } from "./lead-answers";
import { PublicInquiryRepository, type PublicInquiryRow } from "./public-inquiry.repository";

const closed = () =>
  new ConflictException({ code: "inquiry_closed", message: "This form isn't taking answers" });

/** The form behind an inquiry's link, and what a visitor sends through it. */
@Injectable()
export class PublicInquiryService {
  constructor(
    private readonly inquiries: PublicInquiryRepository,
    private readonly notifier: LeadNotifier,
  ) {}

  async view(agency: AgencyRow, slug: string): Promise<PublicInquiry> {
    return this.display(await this.find(agency, slug));
  }

  display(inquiry: PublicInquiryRow): PublicInquiry {
    if (!inquiry.takingAnswers) return { state: "closed", title: inquiry.title };
    const { title, intro, emailRule, phoneRule, questions } = inquiry;
    return { state: "open", title, intro, emailRule, phoneRule, questions };
  }

  /**
   * A filled hidden field or a form sent faster than a person could fill it
   * is thanked and dropped, so a script learns nothing from the reply.
   */
  async submit(
    agency: AgencyRow,
    slug: string,
    input: Required<PublicLead>,
    now = Date.now(),
  ): Promise<PublicLeadReceipt> {
    const inquiry = await this.find(agency, slug);
    if (!inquiry.takingAnswers) throw closed();
    const receipt = { thankYou: inquiry.thankYou };
    if (input.website || now - input.startedAt < INQUIRY_MIN_FILL_MS) return receipt;
    return this.save(agency, inquiry, checkLead(inquiry, input));
  }

  async save(
    agency: AgencyRow,
    inquiry: PublicInquiryRow,
    lead: CheckedLead,
    assistantRequestId?: string,
  ) {
    if (!inquiry.takingAnswers) throw closed();
    const id = await this.inquiries.addLead(agency.id, inquiry.id, lead, assistantRequestId);
    await afterCommit(() => this.notifier.arrived(agency, { id, name: lead.name, inquiry }));
    return { thankYou: inquiry.thankYou };
  }

  /** Unknown, malformed and another agency's links all get the same 404. */
  async find(agency: AgencyRow, slug: string): Promise<PublicInquiryRow> {
    const inquiry = inquirySlugSchema.safeParse(slug).success
      ? await this.inquiries.findBySlug(agency.id, slug)
      : null;
    if (!inquiry) throw notFound();
    return inquiry;
  }
}
