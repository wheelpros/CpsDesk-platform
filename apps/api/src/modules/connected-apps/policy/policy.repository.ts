import { withPilotTenant } from "../../oauth/pilot-tenant.repository";
import { Inject, Injectable } from "@nestjs/common";
import { connectedAppPolicies as policies, type Db, type TenantTx } from "@cpsdesk/db";
import { APP_CONFIG, type AppConfig } from "../../../config";
import { DB } from "../../../core/database/database.module";
import { switchedOn } from "../../oauth/mcp-switches";
import { acceptedPolicy, type Audience } from "./stored-policy";

export async function policyRowIn(tx: TenantTx, lock?: "share" | "update") {
  const query = tx
    .select({
      revision: policies.revision,
      staffEnabled: policies.staffEnabled,
      applications: policies.applications,
    })
    .from(policies);
  const [row] = await (lock ? query.for(lock) : query);
  return row;
}

/** The row to change, created closed on first use so there is always one to hold. */
export async function lockedPolicyIn(tx: TenantTx, agencyId: string) {
  await tx
    .insert(policies)
    .values({ agencyId, applications: { version: 1, applications: [] } })
    .onConflictDoNothing();
  return (await policyRowIn(tx, "update"))!;
}

/**
 * The agency's policy inside the caller's transaction. A new grant holds it for
 * share and a change holds it for update, so one of the two sees the other.
 */
export async function policyIn(
  tx: TenantTx,
  config: AppConfig,
  audience?: Audience,
  lock?: "share" | "update",
) {
  return acceptedPolicy(await policyRowIn(tx, lock), switchedOn(config, "MCP_GATEWAY"), audience);
}

@Injectable()
export class PolicyRepository {
  constructor(
    @Inject(DB) private readonly db: Db,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  current(agencyId: string, audience?: Audience) {
    return withPilotTenant(this.db, agencyId, (tx) => policyIn(tx, this.config, audience));
  }
}
