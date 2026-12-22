import { accountTokens, and, eq, isNull, type TenantTx } from "@cpsdesk/db";
import { hashToken, newToken } from "../tokens";

type AccountToken = typeof accountTokens.$inferSelect;
export type NewAccountToken = Pick<AccountToken, "userId" | "purpose" | "createdBy" | "expiresAt">;

/**
 * Issues a one-time link inside the caller's transaction. Any unused link of
 * the same purpose stops working, so only the newest one does. Returns the
 * secret for the email; only its hash is stored.
 */
export async function issueAccountToken(
  tx: TenantTx,
  agencyId: string,
  link: NewAccountToken,
): Promise<string> {
  await tx
    .update(accountTokens)
    .set({ usedAt: new Date() })
    .where(
      and(
        eq(accountTokens.userId, link.userId),
        eq(accountTokens.purpose, link.purpose),
        isNull(accountTokens.usedAt),
      ),
    );
  const token = newToken();
  await tx.insert(accountTokens).values({ agencyId, ...link, tokenHash: hashToken(token) });
  return token;
}
