import { Inject, Injectable } from "@nestjs/common";
import { connectedAppPolicies as policies, withTenant, type Db, type TenantTx } from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { currentPolicy } from "./stored-policy";

/**
 * The agency's policy inside the caller's transaction. A new grant holds it for
 * share and a change holds it for update, so one of the two sees the other.
 */
export async function policyIn(tx: TenantTx, lock?: "share" | "update") {
  const query = tx
    .select({
      revision: policies.revision,
      staffEnabled: policies.staffEnabled,
      applications: policies.applications,
    })
    .from(policies);
  const [row] = await (lock ? query.for(lock) : query);
  return currentPolicy(row);
}

@Injectable()
export class PolicyRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  current(agencyId: string) {
    return withTenant(this.db, agencyId, (tx) => policyIn(tx));
  }
}
