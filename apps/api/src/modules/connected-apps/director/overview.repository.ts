import { withPilotTenant } from "../../oauth/pilot-tenant.repository";
import { connectionFields } from "../grants/grants.repository";
import { Inject, Injectable } from "@nestjs/common";
import { PAGE_SIZE, type StaffConnectionQuery } from "@cpsdesk/contracts";
import {
  and,
  asc,
  count,
  desc,
  eq,
  inArray,
  oauthClients,
  oauthGrants as grants,
  sessions,
  users,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { APP_CONFIG, type AppConfig } from "../../../config";
import { DB } from "../../../core/database/database.module";
import { offsetOf } from "../../../core/http/paging";
import { switchedOn } from "../../oauth/mcp-switches";
import { activeGrant, originSession } from "../grants/active-grants";
import { policyIn, policyRowIn } from "../policy/policy.repository";
import { acceptedPolicy, clientsEnabled, selectedApplications } from "../policy/stored-policy";
import { activeId } from "./platforms";

const owner = eq(users.id, sessions.userId);

/** The policy as the Director sees it, with who holds a live connection. */
export async function overviewIn(tx: TenantTx, gatewayEnabled: boolean) {
  const row = await policyRowIn(tx);
  const live = activeGrant(acceptedPolicy(row, gatewayEnabled, "all").allowed);
  const applications = await tx
    .select({ id: grants.applicationId, connections: count() })
    .from(grants)
    .innerJoin(sessions, originSession)
    .where(live)
    .groupBy(grants.applicationId);
  const people = await tx
    .select({ id: users.id, name: users.name, connections: count() })
    .from(grants)
    .innerJoin(sessions, originSession)
    .innerJoin(users, owner)
    .where(live)
    .groupBy(users.id, users.name)
    .orderBy(asc(users.name), asc(users.id));
  return {
    revision: row?.revision ?? 0,
    clientsEnabled: clientsEnabled(row),
    staffEnabled: row?.staffEnabled ?? false,
    selected: selectedApplications(row),
    applications,
    people,
  };
}

@Injectable()
export class OverviewRepository {
  constructor(
    @Inject(DB) private readonly db: Db,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  private get gatewayEnabled() {
    return switchedOn(this.config, "MCP_GATEWAY");
  }

  overview(agencyId: string) {
    return withPilotTenant(this.db, agencyId, (tx) => overviewIn(tx, this.gatewayEnabled));
  }

  hostedRegistrations(agencyId: string, documentIds: string[]) {
    return withPilotTenant(this.db, agencyId, (tx) =>
      tx
        .select()
        .from(oauthClients)
        .where(
          and(
            eq(oauthClients.agencyId, agencyId),
            eq(oauthClients.method, "cimd"),
            inArray(oauthClients.clientId, documentIds),
          ),
        ),
    );
  }

  page(agencyId: string, { page, userId, applicationId }: StaffConnectionQuery) {
    return withPilotTenant(this.db, agencyId, async (tx) => {
      const { allowed, access } = await policyIn(tx, this.config, "all");
      const where = and(
        activeGrant(allowed),
        userId ? eq(sessions.userId, userId) : undefined,
        applicationId
          ? eq(grants.applicationId, activeId(applicationId, this.gatewayEnabled))
          : undefined,
      );
      const rows = await tx
        .select({
          ...connectionFields,
          person: { id: users.id, name: users.name },
        })
        .from(grants)
        .innerJoin(sessions, originSession)
        .innerJoin(users, owner)
        .where(where)
        .orderBy(desc(grants.createdAt), desc(grants.id))
        .limit(PAGE_SIZE)
        .offset(offsetOf(page));
      const [total] = await tx
        .select({ n: count() })
        .from(grants)
        .innerJoin(sessions, originSession)
        .where(where);
      return { rows, total: total!.n, access };
    });
  }
}
