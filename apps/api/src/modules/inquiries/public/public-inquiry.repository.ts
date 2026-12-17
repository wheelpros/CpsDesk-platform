import { Inject, Injectable } from "@nestjs/common";
import {
  recordAudit,
  eq,
  inquiries,
  inquiryLeadAnswers,
  inquiryLeads,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { questionsOf } from "../inquiry-questions.repository";
import { takingAnswers } from "../taking-answers";
import type { AskedInquiry, CheckedLead } from "./lead-answers";

export interface PublicInquiryRow extends AskedInquiry {
  id: string;
  version: number;
  title: string;
  intro: string | null;
  thankYou: string | null;
  ownerUserId: string;
  takingAnswers: boolean;
}

/** What a visitor can reach through an inquiry's link, inside the agency's transaction. */
@Injectable()
export class PublicInquiryRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async findBySlug(agencyId: string, slug: string): Promise<PublicInquiryRow | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [row] = await tx
        .select({
          id: inquiries.id,
          version: inquiries.version,
          title: inquiries.title,
          intro: inquiries.intro,
          thankYou: inquiries.thankYou,
          ownerUserId: inquiries.ownerUserId,
          emailRule: inquiries.emailRule,
          phoneRule: inquiries.phoneRule,
          takingAnswers,
        })
        .from(inquiries)
        .where(eq(inquiries.slug, slug));
      if (!row) return null;
      return { ...row, questions: await questionsOf(tx, row.id) };
    });
  }

  /** The new lead's id. */
  async addLead(
    agencyId: string,
    inquiryId: string,
    lead: CheckedLead,
    assistantRequestId?: string,
  ): Promise<string> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [row] = await tx
        .insert(inquiryLeads)
        .values({
          agencyId,
          inquiryId,
          source: assistantRequestId ? "ai" : "web",
          name: lead.name,
          email: lead.email,
          phone: lead.phone,
        })
        .returning({ id: inquiryLeads.id });
      if (lead.answers.length) {
        await tx
          .insert(inquiryLeadAnswers)
          .values(lead.answers.map((answer) => ({ ...answer, agencyId, leadId: row!.id })));
      }
      if (assistantRequestId) {
        await recordAudit(
          tx,
          agencyId,
          { via: "ai", userId: null, requestId: assistantRequestId, ipAddress: null },
          { action: "inquiry.answered", targetType: "inquiry", targetId: inquiryId },
        );
      }
      return row!.id;
    });
  }
}
