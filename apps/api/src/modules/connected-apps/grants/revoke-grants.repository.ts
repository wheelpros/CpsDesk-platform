import {
  and,
  isNull,
  oauthGrants as grants,
  recordAudit,
  sessions,
  sql,
  type Actor,
  type TenantTx,
} from "@cpsdesk/db";
import { appName } from "../../oauth/clients";
import { acceptsApplication } from "../../oauth/profiles/hosted";
import { originSession } from "./active-grants";

/** Ends every matching approval and says how many of them still worked. */
export async function revokeGrants(
  tx: TenantTx,
  matching: ReturnType<typeof and>,
  gatewayEnabled: boolean,
) {
  const rows = await tx
    .update(grants)
    .set({ revokedAt: sql`now()` })
    .from(sessions)
    .where(and(originSession, isNull(grants.revokedAt), matching))
    .returning({
      applicationId: grants.applicationId,
      live: sql<boolean>`${sessions.revokedAt} is null and ${grants.expiresAt} > now()`,
    });
  return rows.filter((row) => row.live && acceptsApplication(row.applicationId, gatewayEnabled))
    .length;
}

export function recordDisconnect(
  tx: TenantTx,
  agencyId: string,
  actor: Actor,
  grant: { id: string; userId: string; applicationId: string },
) {
  return recordAudit(tx, agencyId, actor, {
    action: "connected_app.disconnected",
    targetType: "connected_app",
    targetId: grant.id,
    label: appName(grant.applicationId),
    clientAccountId: null,
    after: { userId: grant.userId },
  });
}
