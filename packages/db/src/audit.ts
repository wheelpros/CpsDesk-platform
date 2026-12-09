import { and, eq, sql } from "drizzle-orm";
import { targetFacts } from "./audit-targets";
import type { TenantTx } from "./client";
import { auditEvents, clientAccounts, users } from "./schema";

export type AuditVia = "browser" | "ai" | "system";

/** Who is acting, carried from the request into every audited write. */
export interface Actor {
  userId: string | null;
  via: AuditVia;
  ipAddress: string | null;
  requestId: string | null;
}

/**
 * Apps narrow the action names by declaring this interface's `action` member
 * (the API points it at the contracts catalogue), so a mistyped action fails
 * to compile without this package depending on the catalogue.
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface AuditActionRegistry {}
export type AuditActionName = AuditActionRegistry extends { action: infer A extends string }
  ? A
  : string;

export interface AuditEntry {
  action: AuditActionName;
  targetType?: string;
  targetId?: string;
  /**
   * How a person recognises the target, and the client it concerns. Both are
   * read from the target itself when left out; a deleted target is gone by
   * the time this runs, so deletes pass them.
   */
  label?: string | null;
  clientAccountId?: string | null;
  before?: unknown;
  after?: unknown;
}

/**
 * Records an audit event inside the caller's transaction, so the change and
 * its record commit or roll back together. The actor's name, role and company
 * and the target's label are copied in, so the row still reads right after
 * they change or leave.
 */
export async function recordAudit(tx: TenantTx, agencyId: string, actor: Actor, entry: AuditEntry) {
  const who = actor.userId ? await actorSnapshot(tx, agencyId, actor.userId) : undefined;
  const target =
    entry.targetType && entry.targetId
      ? await targetFacts(tx, entry.targetType, entry.targetId)
      : undefined;
  await tx.insert(auditEvents).values({
    agencyId,
    actorUserId: actor.userId,
    actorName: who?.name ?? null,
    actorRole: who?.role ?? null,
    actorCompany: who?.company ?? null,
    via: actor.via,
    ipAddress: actor.ipAddress,
    requestId: actor.requestId,
    action: entry.action,
    targetType: entry.targetType ?? null,
    targetId: entry.targetId ?? null,
    targetLabel: entry.label ?? target?.label ?? null,
    clientAccountId:
      entry.clientAccountId ?? target?.clientAccountId ?? who?.clientAccountId ?? null,
    before: entry.before ?? null,
    after: entry.after ?? null,
  });
}

async function actorSnapshot(tx: TenantTx, agencyId: string, userId: string) {
  const [row] = await tx
    .select({
      name: users.name,
      role: sql<
        string | null
      >`case when ${users.kind} = 'client' then 'client' else ${users.role} end`,
      company: clientAccounts.name,
      clientAccountId: clientAccounts.id,
    })
    .from(users)
    .leftJoin(
      clientAccounts,
      and(
        eq(users.kind, "client"),
        eq(clientAccounts.agencyId, users.agencyId),
        eq(clientAccounts.id, users.clientAccountId),
      ),
    )
    .where(and(eq(users.agencyId, agencyId), eq(users.id, userId)));
  return row;
}

/**
 * Removes up to 5,000 audit rows older than the 12 months Tracking keeps, for
 * the agency on the transaction, and answers how many went. The API's role
 * can't delete audit rows itself; prune_audit_events() does only this.
 */
export async function pruneAuditEvents(tx: TenantTx): Promise<number> {
  const result = await tx.execute<{ removed: number }>(sql`select prune_audit_events() as removed`);
  return result.rows[0]?.removed ?? 0;
}
