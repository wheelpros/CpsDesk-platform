import { clientAccounts, eq, type TenantTx } from "@cpsdesk/db";

/** Every team change locks the account row first, so two requests can't both take the last place. */
export async function lockAccount(tx: TenantTx, accountId: string) {
  const [account] = await tx
    .select({ ownerUserId: clientAccounts.ownerUserId })
    .from(clientAccounts)
    .where(eq(clientAccounts.id, accountId))
    .for("update");
  return account ?? null;
}
