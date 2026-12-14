import { Inject, Injectable } from "@nestjs/common";
import { PAGE_SIZE } from "@cpsdesk/contracts";
import {
  and,
  count,
  desc,
  eq,
  isNull,
  mcpCalls,
  oauthGrants as grants,
  recordAudit,
  sessions,
  sql,
  withTenant,
  type Actor,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { offsetOf } from "../../../core/http/paging";
import { appName } from "../../oauth/clients";
import { policyIn } from "../policy/policy.repository";
import { activeGrant, originSession } from "./active-grants";
import { recordDisconnect } from "./revoke-grants.repository";
import type { PilotConsent } from "./pilot-consent";

interface Approval {
  sessionId: string;
  applicationId: string;
  providerHash: string;
  expiresAt: Date;
  consent: PilotConsent;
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

@Injectable()
export class GrantsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** False when the policy moved since the person saw it, or no longer allows the app. */
  create(agencyId: string, approval: Approval, revision: number, actor: Actor) {
    return withTenant(this.db, agencyId, async (tx) => {
      const policy = await policyIn(tx, "share");
      if (policy.revision !== revision || !policy.allowed.includes(approval.applicationId))
        return false;
      const [grant] = await tx
        .insert(grants)
        .values({ agencyId, ...approval })
        .returning({ id: grants.id });
      await recordAudit(tx, agencyId, actor, {
        action: "connected_app.approved",
        targetType: "connected_app",
        targetId: grant!.id,
        label: appName(approval.applicationId),
        clientAccountId: null,
      });
      return true;
    });
  }

  active(agencyId: string, userId: string, providerHash: string) {
    return withTenant(this.db, agencyId, async (tx) => {
      const { allowed } = await policyIn(tx);
      const [grant] = await tx
        .select({ applicationId: grants.applicationId, consent: grants.consent })
        .from(grants)
        .innerJoin(sessions, originSession)
        .where(and(activeFor(userId, allowed), eq(grants.providerHash, providerHash)));
      return grant;
    });
  }

  async revoke(agencyId: string, providerHash: string) {
    await withTenant(this.db, agencyId, (tx) =>
      tx
        .update(grants)
        .set({ revokedAt: sql`now()` })
        .where(and(eq(grants.providerHash, providerHash), isNull(grants.revokedAt))),
    );
  }

  page(agencyId: string, userId: string, page: number) {
    return withTenant(this.db, agencyId, async (tx) => {
      const { allowed } = await policyIn(tx);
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
      return { rows, total: total!.n, enabled: allowed.length > 0 };
    });
  }

  disconnect(agencyId: string, userId: string, id: string, actor: Actor) {
    return withTenant(this.db, agencyId, async (tx) => {
      const { allowed } = await policyIn(tx);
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
