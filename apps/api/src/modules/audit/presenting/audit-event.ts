import { AUDIT_ACTIONS, isAuditAction, type AuditEvent } from "@cpsdesk/contracts";
import type { AuditRow } from "../history/audit.repository";

const targetKey = (row: AuditRow) => `${row.targetType}:${row.targetId}`;

/** A stored event as Tracking reads it: names from the snapshot, never IP or request id. */
export function toAuditEvent(
  row: AuditRow,
  changes: AuditEvent["changes"],
  existing: Set<string>,
): AuditEvent {
  return {
    id: row.id,
    action: row.action,
    area: isAuditAction(row.action) ? AUDIT_ACTIONS[row.action].area : null,
    actor: {
      id: row.actorUserId,
      name: row.actorName,
      role: row.actorRole,
      company: row.actorCompany,
      removed: row.actorUserId !== null && !row.actorExists,
    },
    via: row.via,
    target: {
      type: row.targetType,
      id: row.targetId,
      label: row.targetLabel,
      exists: existing.has(targetKey(row)),
    },
    client:
      row.clientAccountId && row.clientName
        ? { id: row.clientAccountId, name: row.clientName }
        : null,
    changes,
    createdAt: row.createdAt.toISOString(),
  };
}
