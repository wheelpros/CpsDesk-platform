import { and, eq, isNull } from "drizzle-orm";
import { recordAudit, type AuditActionName } from "../audit-log";
import type { Db, TenantTx } from "../client";
import { agencies, sessions } from "../schema";
import type { AgencyStatus } from "../schema/core/agencies";
import { lockAgency } from "./lock-agency";
import { enterAgency, PLATFORM } from "./platform-actor";

interface Transition {
  from: AgencyStatus;
  to: AgencyStatus;
  action: AuditActionName;
}

/** Archiving goes through suspension both ways, so nobody loses or regains access in one step by mistake. */
const TRANSITIONS = {
  suspend: { from: "active", to: "suspended", action: "agency.suspended" },
  reactivate: { from: "suspended", to: "active", action: "agency.reactivated" },
  archive: { from: "suspended", to: "archived", action: "agency.archived" },
  restore: { from: "archived", to: "suspended", action: "agency.restored" },
} as const satisfies Record<string, Transition>;

export type StatusChange = keyof typeof TRANSITIONS;

/**
 * Moves an agency along its lifecycle. Asking for the state it is already in
 * changes nothing. No data is deleted; archiving also ends every session, so
 * everyone signs in again if the agency ever returns. Run as cps_owner.
 */
export async function changeAgencyStatus(
  db: Db,
  subdomain: string,
  change: StatusChange,
): Promise<"changed" | "unchanged"> {
  const { from, to, action } = TRANSITIONS[change];
  return db.transaction(async (tx) => {
    const agency = await lockAgency(tx, subdomain);
    if (agency.status === to) return "unchanged";
    if (agency.status !== from)
      throw new Error(`"${subdomain}" is ${agency.status}; only a ${from} agency can do that.`);

    await enterAgency(tx, agency.id);
    await tx.update(agencies).set({ status: to }).where(eq(agencies.id, agency.id));
    if (to === "archived") await endSessions(tx, agency.id);
    await recordAudit(tx, agency.id, PLATFORM, {
      action,
      targetType: "agency",
      targetId: agency.id,
    });
    return "changed";
  });
}

const endSessions = (tx: TenantTx, agencyId: string) =>
  tx
    .update(sessions)
    .set({ revokedAt: new Date() })
    .where(and(eq(sessions.agencyId, agencyId), isNull(sessions.revokedAt)));
