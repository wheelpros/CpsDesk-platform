import { Inject, Injectable } from "@nestjs/common";
import type { InquiryQuestion, LeadStatus } from "@cpsdesk/contracts";
import {
  asc,
  eq,
  inArray,
  inquiries,
  inquiryLeadAnswers,
  inquiryLeads,
  recordAudit,
  withTenant,
  type Actor,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { questionsOf } from "../inquiry-questions.repository";

export interface ExportedAnswer {
  questionId: string | null;
  prompt: string;
  text: string | null;
  choices: string[] | null;
}

export interface ExportedLead {
  name: string;
  email: string | null;
  phone: string | null;
  status: LeadStatus;
  submittedAt: Date;
  answers: ExportedAnswer[];
}

export interface InquiryLeads {
  title: string;
  questions: InquiryQuestion[];
  leads: ExportedLead[];
}

/** Every lead of one inquiry, oldest first, for the workbook. */
@Injectable()
export class LeadExportRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Null when there is no such inquiry. The export is recorded in the same transaction. */
  async read(agencyId: string, inquiryId: string, actor: Actor): Promise<InquiryLeads | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [inquiry] = await tx
        .select({ title: inquiries.title })
        .from(inquiries)
        .where(eq(inquiries.id, inquiryId));
      if (!inquiry) return null;
      const leads = await tx
        .select()
        .from(inquiryLeads)
        .where(eq(inquiryLeads.inquiryId, inquiryId))
        .orderBy(asc(inquiryLeads.submittedAt), asc(inquiryLeads.id));
      const answers = leads.length
        ? await tx
            .select()
            .from(inquiryLeadAnswers)
            .where(
              inArray(
                inquiryLeadAnswers.leadId,
                leads.map((lead) => lead.id),
              ),
            )
            .orderBy(asc(inquiryLeadAnswers.position))
        : [];
      await recordAudit(tx, agencyId, actor, {
        action: "inquiry.leads_exported",
        targetType: "inquiry",
        targetId: inquiryId,
      });
      return {
        title: inquiry.title,
        questions: await questionsOf(tx, inquiryId),
        leads: leads.map((lead) => ({
          name: lead.name,
          email: lead.email,
          phone: lead.phone,
          status: lead.status,
          submittedAt: lead.submittedAt,
          answers: answers.filter((answer) => answer.leadId === lead.id),
        })),
      };
    });
  }
}
