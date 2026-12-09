import { and, eq, sql } from "drizzle-orm";
import type { TenantTx } from "../client";
import { clientAccounts, users } from "../schema";

/** The actor as Tracking names them: name, role ("client" for client users) and company. */
export async function actorSnapshot(tx: TenantTx, agencyId: string, userId: string) {
  const [row] = await tx
    .select({
      name: users.name,
      role: sql<
        string | null
      >`case when ${users.kind} = 'client' then 'client' else ${users.role} end`,
      company: clientAccounts.name,
      clientAccountId: clientAccounts.id,
    })
    .from(users)
    .leftJoin(
      clientAccounts,
      and(
        eq(users.kind, "client"),
        eq(clientAccounts.agencyId, users.agencyId),
        eq(clientAccounts.id, users.clientAccountId),
      ),
    )
    .where(and(eq(users.agencyId, agencyId), eq(users.id, userId)));
  return row;
}
