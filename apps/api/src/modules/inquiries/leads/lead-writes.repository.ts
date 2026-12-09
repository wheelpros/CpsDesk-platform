import { Inject, Injectable } from "@nestjs/common";
import type { AuditAction, LeadStatus } from "@cpsdesk/contracts";
import {
  eq,
  inquiryLeadNotes,
  inquiryLeads,
  recordAudit,
  withTenant,
  type Actor,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";

interface Author {
  id: string;
  name: string;
}

/** Following a lead up. Each change runs inside the agency's transaction. */
@Injectable()
export class LeadWritesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async setStatus(agencyId: string, id: string, status: LeadStatus, actor: Actor): Promise<void> {
    await this.changeStatus(agencyId, id, { status }, actor, "lead.status_changed");
  }

  async linkClient(agencyId: string, id: string, clientId: string, actor: Actor): Promise<void> {
    const change = { status: "client" as const, clientAccountId: clientId };
    await this.changeStatus(agencyId, id, change, actor, "lead.made_client");
  }

  async addNote(agencyId: string, leadId: string, author: Author, body: string): Promise<void> {
    await withTenant(this.db, agencyId, (tx) =>
      tx
        .insert(inquiryLeadNotes)
        .values({ agencyId, leadId, authorUserId: author.id, authorName: author.name, body }),
    );
  }

  /** False when there is no such lead. */
  async delete(agencyId: string, id: string, actor: Actor): Promise<boolean> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [gone] = await tx.delete(inquiryLeads).where(eq(inquiryLeads.id, id)).returning({
        name: inquiryLeads.name,
        inquiryId: inquiryLeads.inquiryId,
        clientAccountId: inquiryLeads.clientAccountId,
      });
      if (!gone) return false;
      await recordAudit(tx, agencyId, actor, {
        action: "lead.deleted",
        targetType: "inquiry_lead",
        targetId: id,
        label: gone.name,
        clientAccountId: gone.clientAccountId,
        before: { name: gone.name, inquiryId: gone.inquiryId },
      });
      return true;
    });
  }

  private async changeStatus(
    agencyId: string,
    id: string,
    change: { status: LeadStatus; clientAccountId?: string },
    actor: Actor,
    action: AuditAction,
  ): Promise<void> {
    await withTenant(this.db, agencyId, async (tx) => {
      const [before] = await tx
        .select({ status: inquiryLeads.status })
        .from(inquiryLeads)
        .where(eq(inquiryLeads.id, id))
        .for("update");
      if (!before || (before.status === change.status && !change.clientAccountId)) return;
      await tx
        .update(inquiryLeads)
        .set({ ...change, statusSince: new Date() })
        .where(eq(inquiryLeads.id, id));
      await recordAudit(tx, agencyId, actor, {
        action,
        targetType: "inquiry_lead",
        targetId: id,
        before,
        after: change,
      });
    });
  }
}
