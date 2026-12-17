import { withPilotTenant } from "../../oauth/pilot-tenant.repository";
import { Inject, Injectable } from "@nestjs/common";
import type {
  AllowedApplication,
  BulkDisconnect,
  ConnectionPolicyUpdate,
} from "@cpsdesk/contracts";
import {
  and,
  connectedAppPolicies as policies,
  eq,
  notInArray,
  oauthGrants as grants,
  recordAudit,
  sessions,
  users,
  sql,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { appName } from "../../oauth/clients";
import { activeGrant, originSession } from "../grants/active-grants";
import { recordDisconnect, revokeGrants } from "../grants/revoke-grants.repository";
import { lockedPolicyIn, policyIn } from "../policy/policy.repository";
import { applicationsRecord, currentPolicy, selectedApplications } from "../policy/stored-policy";

function targetOf(target: BulkDisconnect) {
  if (target.target === "person") return eq(sessions.userId, target.userId);
  if (target.target === "application") return eq(grants.applicationId, target.applicationId);
  return undefined;
}

function moveRevision(tx: TenantTx, values: Partial<typeof policies.$inferInsert> = {}) {
  return tx.update(policies).set({
    ...values,
    revision: sql`${policies.revision} + 1`,
    updatedAt: sql`now()`,
  });
}

/** Such as "ChatGPT, Claude (clients:read projects:read)". */
function described(apps: AllowedApplication[]) {
  return apps
    .map(({ id, access }) => appName(id) + (access.length ? ` (${access.join(" ")})` : ""))
    .join(", ");
}

@Injectable()
export class PolicyChangesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /**
   * Saves the Director's choice. Only apps staff could use before and still can
   * keep their connections, so turning an app on never revives an approval. Narrowing an
   * app's access keeps its connections, which lose that access from their next call.
   * "stale" when the policy moved since the Director read it.
   */
  save(agencyId: string, next: ConnectionPolicyUpdate, actor: Actor) {
    return withPilotTenant(this.db, agencyId, async (tx) => {
      const row = await lockedPolicyIn(tx, agencyId);
      if (row.revision !== next.revision) return "stale" as const;
      const before = currentPolicy(row).allowed;
      const chosen = next.staffEnabled ? next.applications.map((app) => app.id) : [];
      const kept = before.filter((id) => chosen.includes(id));
      const disconnected = await revokeGrants(tx, notInArray(grants.applicationId, kept));
      await moveRevision(tx, {
        staffEnabled: next.staffEnabled,
        applications: applicationsRecord(next.applications),
      });
      await recordAudit(tx, agencyId, actor, {
        action: "connected_app.policy_changed",
        before: {
          staffAccess: row.staffEnabled ? "on" : "off",
          applications: described(selectedApplications(row)),
        },
        after: {
          staffAccess: next.staffEnabled ? "on" : "off",
          applications: described(next.applications),
          disconnected,
        },
      });
      return { disconnected };
    });
  }

  disconnectMany(agencyId: string, target: BulkDisconnect, actor: Actor) {
    return withPilotTenant(this.db, agencyId, async (tx) => {
      if (target.target === "person") {
        const [staff] = await tx
          .select({ id: users.id })
          .from(users)
          .where(
            and(eq(users.id, target.userId), eq(users.kind, "staff"), eq(users.status, "active")),
          );
        if (!staff) return "missing" as const;
      }
      const row = await lockedPolicyIn(tx, agencyId);
      if (row.revision !== target.revision) return "stale" as const;
      const disconnected = await revokeGrants(tx, targetOf(target));
      await moveRevision(tx);
      await recordAudit(tx, agencyId, actor, {
        action: "connected_app.bulk_disconnected",
        after: {
          disconnected,
          ...(target.target === "person" && { userId: target.userId }),
          ...(target.target === "application" && { application: appName(target.applicationId) }),
        },
      });
      return { disconnected, revision: row.revision + 1 };
    });
  }

  disconnectOne(agencyId: string, id: string, actor: Actor) {
    return withPilotTenant(this.db, agencyId, async (tx) => {
      const { allowed } = await policyIn(tx);
      const [grant] = await tx
        .update(grants)
        .set({ revokedAt: sql`now()` })
        .from(sessions)
        .where(and(eq(grants.id, id), originSession, activeGrant(allowed)))
        .returning({ applicationId: grants.applicationId, userId: sessions.userId });
      if (grant) await recordDisconnect(tx, agencyId, actor, { id, ...grant });
      return !!grant;
    });
  }
}
