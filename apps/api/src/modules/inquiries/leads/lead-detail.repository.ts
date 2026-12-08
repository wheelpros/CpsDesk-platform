import { Inject, Injectable } from "@nestjs/common";
import type { LeadAnswer, LeadDetail, LeadNoteReply } from "@cpsdesk/contracts";
import {
  asc,
  clientAccounts,
  eq,
  inquiries,
  inquiryLeadAnswers,
  inquiryLeadNotes,
  inquiryLeads,
  users,
  withTenant,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { toSummary } from "./leads.repository";

export type StoredLead = Omit<LeadDetail, "can">;

/** One lead with everything the lead sheet shows, inside the agency's transaction. */
@Injectable()
export class LeadDetailRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async find(agencyId: string, id: string): Promise<StoredLead | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [row] = await tx
        .select({
          lead: inquiryLeads,
          inquiry: { id: inquiries.id, title: inquiries.title },
          owner: { id: users.id, name: users.name },
          client: { id: clientAccounts.id, name: clientAccounts.name },
        })
        .from(inquiryLeads)
        .innerJoin(inquiries, eq(inquiries.id, inquiryLeads.inquiryId))
        .innerJoin(users, eq(users.id, inquiries.ownerUserId))
        .leftJoin(clientAccounts, eq(clientAccounts.id, inquiryLeads.clientAccountId))
        .where(eq(inquiryLeads.id, id));
      if (!row) return null;
      return {
        ...toSummary(row),
        owner: row.owner,
        client: row.client,
        answers: await answersOf(tx, id),
        notes: await notesOf(tx, id),
      };
    });
  }
}

async function answersOf(tx: TenantTx, leadId: string): Promise<LeadAnswer[]> {
  const rows = await tx
    .select()
    .from(inquiryLeadAnswers)
    .where(eq(inquiryLeadAnswers.leadId, leadId))
    .orderBy(asc(inquiryLeadAnswers.position));
  return rows.map(({ prompt, text, choices, questionId }) => ({
    prompt,
    text,
    choices,
    removed: questionId === null,
  }));
}

async function notesOf(tx: TenantTx, leadId: string): Promise<LeadNoteReply[]> {
  const rows = await tx
    .select()
    .from(inquiryLeadNotes)
    .where(eq(inquiryLeadNotes.leadId, leadId))
    .orderBy(asc(inquiryLeadNotes.createdAt), asc(inquiryLeadNotes.id));
  return rows.map(({ id, authorName, body, createdAt }) => ({
    id,
    authorName,
    body,
    createdAt: createdAt.toISOString(),
  }));
}
