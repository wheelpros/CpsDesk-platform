import { withTenant, type Db, type TenantTx } from "@cpsdesk/db";

// Set both limits with the tenant in one round trip. Neither survives commit or rollback.
export function withPilotTenant<T>(db: Db, agencyId: string, run: (tx: TenantTx) => Promise<T>) {
  return withTenant(db, agencyId, run, { statementMs: 1500, lockMs: 500 });
}
