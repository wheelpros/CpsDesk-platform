import { accountTokens, and, eq, gt, isNull, users, type TenantTx } from "@cpsdesk/db";

type AccountTokenRow = typeof accountTokens.$inferSelect;

/** An unused, unexpired link with its active owner, locked until the transaction ends. */
export function liveToken(tx: TenantTx, tokenHash: string, purpose: AccountTokenRow["purpose"]) {
  return tx
    .select({ token: accountTokens, user: users })
    .from(accountTokens)
    .innerJoin(
      users,
      and(eq(users.agencyId, accountTokens.agencyId), eq(users.id, accountTokens.userId)),
    )
    .where(
      and(
        eq(accountTokens.tokenHash, tokenHash),
        eq(accountTokens.purpose, purpose),
        isNull(accountTokens.usedAt),
        gt(accountTokens.expiresAt, new Date()),
        eq(users.status, "active"),
      ),
    )
    .for("update", { of: accountTokens });
}

/** Uses the link up; null when it was already spent, so two tabs racing can't both use it. */
export async function spendToken(
  tx: TenantTx,
  tokenHash: string,
  purpose: AccountTokenRow["purpose"],
) {
  const [found] = await liveToken(tx, tokenHash, purpose);
  if (!found) return null;
  const spent = await tx
    .update(accountTokens)
    .set({ usedAt: new Date() })
    .where(and(eq(accountTokens.id, found.token.id), isNull(accountTokens.usedAt)))
    .returning({ id: accountTokens.id });
  return spent.length ? found : null;
}
