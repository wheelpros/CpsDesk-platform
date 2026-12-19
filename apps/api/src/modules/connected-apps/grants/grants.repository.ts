import { withPilotTenant } from "../../oauth/pilot-tenant.repository";
import { Inject, Injectable } from "@nestjs/common";
import { PAGE_SIZE } from "@cpsdesk/contracts";
import {
  and,
  count,
  desc,
  eq,
  gt,
  isNull,
  oauthClients,
  users,
  mcpCalls,
  oauthGrants as grants,
  recordAudit,
  sessions,
  sql,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { APP_CONFIG, type AppConfig } from "../../../config";
import { DB } from "../../../core/database/database.module";
import { offsetOf } from "../../../core/http/paging";
import { appName } from "../../oauth/clients";
import type { AccessLimits } from "../access/staff-policy";
import { activePersonIn } from "../../oauth/staff.repository";
import { AccessCatalog } from "../../oauth/access-catalog";
import { policyIn } from "../policy/policy.repository";
import { activeGrant, originSession } from "./active-grants";
import { recordDisconnect } from "./revoke-grants.repository";
import { resolveClientIn } from "../../oauth/registrations/clients.repository";
import type { ClientIdentity } from "../../oauth/registrations/registration";
import { approvedAccess, storedConsent, type StoredConsent } from "./stored-consent";

interface Approval {
  sessionId: string;
  accountId: string;
  client: ClientIdentity;
  providerHash: string;
  expiresAt: Date;
  consent: StoredConsent;
}

export const connectionFields = {
  id: grants.id,
  lastUsedAt: sql<Date | null>`(
  select max(${mcpCalls.createdAt}) from ${mcpCalls}
  where ${mcpCalls.agencyId} = ${grants.agencyId}
    and ${mcpCalls.grantHash} = ${grants.providerHash}
    and ${mcpCalls.outcome} = 'success'
  )`.mapWith(grants.createdAt),
  applicationId: grants.applicationId,
  createdAt: grants.createdAt,
  expiresAt: grants.expiresAt,
  consent: grants.consent,
};

function activeFor(userId: string, allowed: string[]) {
  return and(eq(sessions.userId, userId), activeGrant(allowed));
}

async function activeSession(tx: TenantTx, agencyId: string, approval: Approval) {
  const [session] = await tx
    .select({ id: sessions.id })
    .from(sessions)
    .innerJoin(users, and(eq(users.agencyId, sessions.agencyId), eq(users.id, sessions.userId)))
    .where(
      and(
        eq(sessions.agencyId, agencyId),
        eq(sessions.id, approval.sessionId),
        eq(sessions.userId, approval.accountId),
        isNull(sessions.revokedAt),
        gt(sessions.expiresAt, sql`now()`),
        approval.consent.version === 3
          ? and(
              eq(users.kind, "client"),
              eq(users.clientAccountId, approval.consent.clientAccountId),
            )
          : eq(users.kind, "staff"),
        eq(users.status, "active"),
      ),
    )
    .for("share");
  return !!session;
}

@Injectable()
export class GrantsRepository {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly catalog: AccessCatalog,
    @Inject(APP_CONFIG) private config: AppConfig,
  ) {}

  /** False when the policy moved since the person saw it, or no longer allows the app. */
  create(agencyId: string, approval: Approval, revision: number, actor: Actor) {
    return withPilotTenant(this.db, agencyId, async (tx) => {
      const clientGrant = approval.consent.version === 3;
      if (clientGrant && !this.catalog.clientsEnabled) return false;
      const policy = await policyIn(tx, "share", clientGrant ? "client" : "staff");
      const { accountId, client, ...values } = approval;
      if (
        policy.revision !== revision ||
        !policy.allowed.includes(client.applicationId) ||
        actor.userId !== accountId ||
        !(await activeSession(tx, agencyId, approval))
      )
        return false;
      const current = await resolveClientIn(
        tx,
        agencyId,
        client.clientId,
        !!this.config.MCP_OAUTH_CIMD,
        true,
      );
      if (
        !current ||
        current.applicationId !== client.applicationId ||
        current.registrationId !== client.registrationId ||
        current.digest !== client.digest ||
        current.profileVersion !== client.profileVersion
      )
        return false;
      const [grant] = await tx
        .insert(grants)
        .values({
          agencyId,
          ...values,
          applicationId: current.applicationId,
          registrationId: current.registrationId,
        })
        .returning({ id: grants.id });
      await recordAudit(tx, agencyId, actor, {
        action: "connected_app.approved",
        targetType: "connected_app",
        targetId: grant!.id,
        label: appName(current.applicationId),
        clientAccountId: null,
      });
      return true;
    });
  }

  private async audience(tx: TenantTx, id: string) {
    const person = await activePersonIn(tx, id);
    if (!person || (person.kind === "client" && !this.catalog.clientsEnabled)) return;
    const policy = await policyIn(tx, undefined, person.kind);
    const { clientAccountId } = person;
    function consentOf(raw: unknown) {
      const consent = storedConsent.safeParse(raw).data;
      const account = consent?.version === 3 ? consent.clientAccountId : null;
      return account === clientAccountId ? consent : undefined;
    }
    return { ...policy, consentOf };
  }
  eligible(
    agencyId: string,
    identity: { accountId: string; clientId: string; providerHash: string },
  ) {
    return withPilotTenant(this.db, agencyId, async (tx) => {
      const audience = await this.audience(tx, identity.accountId);
      if (!audience) return false;
      const { allowed } = audience;
      const client = await resolveClientIn(
        tx,
        agencyId,
        identity.clientId,
        !!this.config.MCP_OAUTH_CIMD,
      );
      if (!client || !allowed.includes(client.applicationId)) return false;
      const [grant] = await tx
        .select({ consent: grants.consent })
        .from(grants)
        .innerJoin(sessions, originSession)
        .where(
          and(
            activeFor(identity.accountId, allowed),
            eq(grants.agencyId, agencyId),
            eq(grants.providerHash, identity.providerHash),
            eq(grants.applicationId, client.applicationId),
            client.registrationId === null
              ? isNull(grants.registrationId)
              : eq(grants.registrationId, client.registrationId),
          ),
        );
      if (!grant || !audience.consentOf(grant.consent)) return false;
      if (!client.registrationId) return true;
      const used = await tx
        .update(oauthClients)
        .set({ lastUsedAt: sql`clock_timestamp()` })
        .where(
          and(
            eq(oauthClients.agencyId, agencyId),
            eq(oauthClients.id, client.registrationId),
            eq(oauthClients.status, "active"),
          ),
        );
      return used.rowCount === 1;
    });
  }

  /** What an eligible connection was approved for, and what the Director allows its app. */
  limits(
    agencyId: string,
    { accountId, providerHash }: { accountId: string; providerHash: string },
  ): Promise<AccessLimits | undefined> {
    return withPilotTenant(this.db, agencyId, async (tx) => {
      const audience = await this.audience(tx, accountId);
      if (!audience) return;
      const { allowed, access } = audience;
      const [grant] = await tx
        .select({ applicationId: grants.applicationId, consent: grants.consent })
        .from(grants)
        .innerJoin(sessions, originSession)
        .where(and(activeFor(accountId, allowed), eq(grants.providerHash, providerHash)));
      const consent = audience.consentOf(grant?.consent);
      if (!grant || !consent) return;
      return {
        allowed: access.get(grant.applicationId) ?? [],
        approved: approvedAccess(consent),
        ...(consent.version === 3 && { clientAccountId: consent.clientAccountId }),
      };
    });
  }

  async revoke(agencyId: string, providerHash: string) {
    await withPilotTenant(this.db, agencyId, async (tx) => {
      const [revoked] = await tx
        .update(grants)
        .set({ revokedAt: sql`now()` })
        .where(
          and(
            eq(grants.agencyId, agencyId),
            eq(grants.providerHash, providerHash),
            isNull(grants.revokedAt),
          ),
        )
        .returning({ id: grants.id, applicationId: grants.applicationId });
      if (revoked)
        await recordAudit(
          tx,
          agencyId,
          { via: "system", userId: null, ipAddress: null, requestId: null },
          {
            action: "connected_app.disconnected",
            targetType: "connected_app",
            targetId: revoked.id,
            label: appName(revoked.applicationId),
            clientAccountId: null,
          },
        );
    });
  }

  page(agencyId: string, userId: string, page: number, kind: "staff" | "client" = "staff") {
    return withPilotTenant(this.db, agencyId, async (tx) => {
      const { allowed, access } = await policyIn(tx, undefined, kind);
      const where = activeFor(userId, allowed);
      const rows = await tx
        .select(connectionFields)
        .from(grants)
        .innerJoin(sessions, originSession)
        .where(where)
        .orderBy(desc(grants.createdAt), desc(grants.id))
        .limit(PAGE_SIZE)
        .offset(offsetOf(page));
      const [total] = await tx
        .select({ n: count() })
        .from(grants)
        .innerJoin(sessions, originSession)
        .where(where);
      return { rows, total: total!.n, enabled: allowed.length > 0, access };
    });
  }

  disconnect(
    agencyId: string,
    userId: string,
    id: string,
    actor: Actor,
    kind: "staff" | "client" = "staff",
  ) {
    return withPilotTenant(this.db, agencyId, async (tx) => {
      const { allowed } = await policyIn(tx, undefined, kind);
      const [changed] = await tx
        .update(grants)
        .set({ revokedAt: sql`now()` })
        .from(sessions)
        .where(and(eq(grants.id, id), originSession, activeFor(userId, allowed)))
        .returning({ applicationId: grants.applicationId });
      if (changed) await recordDisconnect(tx, agencyId, actor, { id, userId, ...changed });
      return !!changed;
    });
  }
}
