import type { TenantTx } from "../client";
import { auditEvents } from "../schema";
import { actorSnapshot } from "./actor-snapshot";
import { targetFacts } from "./targets";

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
  const named = entry.label !== undefined && entry.clientAccountId !== undefined;
  const target =
    !named && entry.targetType && entry.targetId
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
