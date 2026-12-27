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
  inArray,
  notInArray,
  or,
  oauthGrants as grants,
  recordAudit,
  sessions,
  users,
  sql,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { APP_CONFIG, type AppConfig } from "../../../config";
import { DB } from "../../../core/database/database.module";
import { appName } from "../../oauth/clients";
import { switchedOn } from "../../oauth/mcp-switches";
import { acceptsApplication } from "../../oauth/profiles/hosted";
import { activeGrant, originSession } from "../grants/active-grants";
import { recordDisconnect, revokeGrants } from "../grants/revoke-grants.repository";
import { lockedPolicyIn, policyIn } from "../policy/policy.repository";
import {
  clientsEnabled,
  applicationsRecord,
  currentPolicy,
  selectedApplications,
} from "../policy/stored-policy";
import { applicationIds, resolveApplications } from "./platforms";

function targetOf(target: BulkDisconnect) {
  if (target.target === "person") return eq(sessions.userId, target.userId);
  if (target.target === "application")
    return inArray(grants.applicationId, applicationIds(target.applicationId));
  return undefined;
}

function moveRevision(tx: TenantTx, values: Partial<typeof policies.$inferInsert> = {}) {
  return tx.update(policies).set({
    ...values,
    revision: sql`${policies.revision} + 1`,
    updatedAt: sql`now()`,
  });
}

/** The approvals in effect, such as "ChatGPT, Claude (clients:read projects:read)". */
function described(apps: AllowedApplication[], gatewayEnabled: boolean) {
  return apps
    .filter(({ id }) => acceptsApplication(id, gatewayEnabled))
    .map(({ id, access }) => appName(id) + (access.length ? ` (${access.join(" ")})` : ""))
    .join(", ");
}

@Injectable()
export class PolicyChangesRepository {
  constructor(
    @Inject(DB) private readonly db: Db,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  private get gatewayEnabled() {
    return switchedOn(this.config, "MCP_GATEWAY");
  }

  /**
   * Saves the Director's choice. Only apps each group could use before and still can
   * keep their connections, so turning an app on never revives an approval. Narrowing an
   * app's access keeps its connections, which lose that access from their next call.
   * "stale" when the policy moved since the Director read it.
   */
  save(agencyId: string, next: ConnectionPolicyUpdate, actor: Actor) {
    const { gatewayEnabled } = this;
    return withPilotTenant(this.db, agencyId, async (tx) => {
      const row = await lockedPolicyIn(tx, agencyId);
      if (row.revision !== next.revision) return "stale" as const;
      const previous = selectedApplications(row);
      const applications = resolveApplications(next.applications, previous, gatewayEnabled);
      const chosen = applications.map((app) => app.id);
      const kept = (kind: "staff" | "client", enabled = false) =>
        enabled ? currentPolicy(row, kind).allowed.filter((id) => chosen.includes(id)) : [];
      const disconnected = await revokeGrants(
        tx,
        or(
          and(
            sql`${grants.consent}->>'version' = '3'`,
            notInArray(grants.applicationId, kept("client", next.clientsEnabled)),
          ),
          and(
            sql`${grants.consent}->>'version' is distinct from '3'`,
            notInArray(grants.applicationId, kept("staff", next.staffEnabled)),
          ),
        ),
        gatewayEnabled,
      );
      await moveRevision(tx, {
        staffEnabled: next.staffEnabled,
        applications: applicationsRecord(applications, next.clientsEnabled),
      });
      await recordAudit(tx, agencyId, actor, {
        action: "connected_app.policy_changed",
        before: {
          clientAccess: clientsEnabled(row) ? "on" : "off",
          staffAccess: row.staffEnabled ? "on" : "off",
          applications: described(previous, gatewayEnabled),
        },
        after: {
          clientAccess: next.clientsEnabled ? "on" : "off",
          staffAccess: next.staffEnabled ? "on" : "off",
          applications: described(applications, gatewayEnabled),
          disconnected,
        },
      });
      return { disconnected };
    });
  }

  disconnectMany(agencyId: string, target: BulkDisconnect, actor: Actor) {
    return withPilotTenant(this.db, agencyId, async (tx) => {
      if (target.target === "person") {
        const [person] = await tx
          .select({ id: users.id })
          .from(users)
          .where(and(eq(users.id, target.userId), eq(users.status, "active")));
        if (!person) return "missing" as const;
      }
      const row = await lockedPolicyIn(tx, agencyId);
      if (row.revision !== target.revision) return "stale" as const;
      const disconnected = await revokeGrants(tx, targetOf(target), this.gatewayEnabled);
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
      const { allowed } = await policyIn(tx, this.config, "all");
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
