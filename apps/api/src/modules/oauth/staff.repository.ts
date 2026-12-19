import { withPilotTenant } from "./pilot-tenant.repository";
import { Inject, Injectable } from "@nestjs/common";
import { DB } from "../../core/database/database.module";
import { and, eq, users, clientAccounts, type TenantTx, type Db } from "@cpsdesk/db";

/** The company and its current owner are resolved inside the agency boundary. */
export async function activePersonIn(tx: TenantTx, id: string) {
  const [row] = await tx
    .select({
      id: users.id,
      name: users.name,
      role: users.role,
      kind: users.kind,
      clientAccountId: users.clientAccountId,
      owner: clientAccounts.ownerUserId,
    })
    .from(users)
    .leftJoin(
      clientAccounts,
      and(
        eq(clientAccounts.agencyId, users.agencyId),
        eq(clientAccounts.id, users.clientAccountId),
      ),
    )
    .where(and(eq(users.id, id), eq(users.status, "active")));
  if (!row || (row.kind === "client" && !row.owner)) return;
  return row;
}
@Injectable()
export class StaffRepository {
  constructor(@Inject(DB) private db: Db) {}
  account(agencyId: string, id: string) {
    return withPilotTenant(this.db, agencyId, (tx) => activePersonIn(tx, id));
  }
  async active(agencyId: string, id: string) {
    const [person] = await withPilotTenant(this.db, agencyId, (tx) =>
      tx
        .select({ id: users.id, name: users.name, kind: users.kind, role: users.role })
        .from(users)
        .where(and(eq(users.id, id), eq(users.kind, "staff"), eq(users.status, "active"))),
    );
    return person;
  }
}
