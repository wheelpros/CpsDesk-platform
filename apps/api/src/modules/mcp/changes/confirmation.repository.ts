import { Inject, Injectable } from "@nestjs/common";
import {
  activeAgencyById,
  activeAgencyIds,
  and,
  eq,
  gt,
  isNull,
  lt,
  mcpConfirmations as rows,
  sql,
  users,
  withTenantChange,
  recordAudit,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { hashToken } from "../../../core/auth/tokens";
import { withPilotTenant } from "../../oauth/pilot-tenant.repository";
import type { StaffPrincipal } from "../access/principal";
import { changeAreas, type AuditAction, type ChangeName } from "@cpsdesk/contracts";

type Owner = StaffPrincipal | { agencyId: string; visitorHash: string };
type Proposal = {
  id: string;
  operation: ChangeName | "submit_inquiry_response";
  code: string;
  summary: string;
  details: unknown;
};
type Proof = { code: string; summary: string };

/** Page changes whose own service keeps no record in Tracking. */
const UNRECORDED: Partial<Record<ChangeName, AuditAction>> = {
  add_lead_note: "connected_app.change_saved",
  edit_my_message: "connected_app.change_saved",
  delete_my_message: "connected_app.change_saved",
  mute_chat: "connected_app.change_saved",
  mark_notification_unread: "connected_app.change_saved",
  set_notification_preferences: "connected_app.change_saved",
  save_my_form_draft: "connected_app.change_saved",
  mark_inquiry_read: "connected_app.marked_read",
};

@Injectable()
export class ConfirmationRepository {
  constructor(@Inject(DB) private readonly db: Db) {}
  atomic<T>(agencyId: string, run: (tx: TenantTx) => Promise<T>) {
    return withTenantChange(this.db, agencyId, run);
  }
  agency(id: string) {
    return activeAgencyById(this.db, id);
  }
  async person(agencyId: string, userId: string, clientAccountId?: string) {
    const [person] = await withPilotTenant(this.db, agencyId, (tx) =>
      tx
        .select()
        .from(users)
        .where(
          and(
            eq(users.id, userId),
            clientAccountId
              ? and(eq(users.kind, "client"), eq(users.clientAccountId, clientAccountId))
              : eq(users.kind, "staff"),
            eq(users.status, "active"),
          ),
        ),
    );
    return person;
  }
  async save(p: Owner, q: Proposal) {
    const [saved] = await withPilotTenant(this.db, p.agencyId, (tx) =>
      tx
        .insert(rows)
        .values({
          agencyId: p.agencyId,
          ...("visitorHash" in p
            ? { visitorHash: p.visitorHash }
            : { userId: p.userId, grantHash: hashToken(p.grantId) }),
          id: q.id,
          operation: q.operation,
          details: q.details,
          codeHash: hashToken(q.code),
          summaryHash: hashToken(q.summary),
          expiresAt: sql`now() + interval '15 minutes'`,
        })
        .returning({ expiresAt: rows.expiresAt }),
    );
    return saved!.expiresAt.toISOString();
  }

  // Commit the claim separately. A crash can leave an unknown outcome, never a second write.
  claim(p: Owner, proof: Proof, allowed: (operation: string) => boolean) {
    return withPilotTenant(this.db, p.agencyId, async (tx) => {
      const [row] = await tx
        .select()
        .from(rows)
        .where(
          and(
            "visitorHash" in p
              ? eq(rows.visitorHash, p.visitorHash)
              : and(eq(rows.userId, p.userId), eq(rows.grantHash, hashToken(p.grantId))),
            eq(rows.codeHash, hashToken(proof.code)),
            eq(rows.summaryHash, hashToken(proof.summary)),
            gt(rows.expiresAt, sql`clock_timestamp()`),
          ),
        )
        .for("update");
      if (!row || !allowed(row.operation)) return;
      if (row.claimedAt) return row;
      const [claimed] = await tx
        .update(rows)
        .set({ claimedAt: sql`clock_timestamp()`, details: null })
        .where(
          and(
            eq(rows.id, row.id),
            isNull(rows.claimedAt),
            gt(rows.expiresAt, sql`clock_timestamp()`),
          ),
        )
        .returning({ id: rows.id });
      return claimed ? row : undefined;
    });
  }

  async finish(tx: TenantTx, id: string, result: unknown) {
    const [saved] = await tx
      .update(rows)
      .set({ result })
      .where(and(eq(rows.id, id), isNull(rows.result), gt(rows.expiresAt, sql`clock_timestamp()`)))
      .returning({ id: rows.id });
    if (!saved) throw new Error("Confirmation expired");
  }

  // The portal's other operations already write Tracking through their shared service.
  async track(
    tx: TenantTx,
    agencyId: string,
    actor: Actor,
    id: string | undefined,
    name: ChangeName,
  ) {
    const unrecorded = UNRECORDED[name];
    if (unrecorded) return recordAudit(tx, agencyId, actor, { action: unrecorded, targetId: id });
    switch (changeAreas[name]) {
      case "my_notifications:write":
      case "my_messages:write":
      case "notifications:write":
      case "messages:write":
        return recordAudit(tx, agencyId, actor, {
          action: "connected_app.marked_read",
          targetId: id,
        });
      case "my_sending:write":
      case "chat_sending:write":
        return recordAudit(tx, agencyId, actor, {
          action: "connected_app.message_sent",
          targetId: id,
        });
      case "reports:write":
        return recordAudit(tx, agencyId, actor, {
          action: "report.work_saved",
          targetType: "activity_report",
          targetId: id,
        });
    }
  }
  agencies() {
    return activeAgencyIds(this.db);
  }
  async prune(agencyId: string) {
    await withPilotTenant(this.db, agencyId, (tx) =>
      tx.delete(rows).where(lt(rows.expiresAt, sql`now()`)),
    );
  }
}
