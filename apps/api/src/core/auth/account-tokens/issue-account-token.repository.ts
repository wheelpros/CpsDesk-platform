import { accountTokens, and, eq, isNull, type TenantTx } from "@cpsdesk/db";
import { hashToken, newToken } from "../tokens";

type AccountToken = typeof accountTokens.$inferSelect;
export type NewAccountToken = Pick<AccountToken, "userId" | "purpose" | "createdBy" | "expiresAt"> &
  Partial<Pick<AccountToken, "newEmail">>;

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
  await cancelLinks(tx, link.userId, link.purpose);
  const token = newToken();
  await tx.insert(accountTokens).values({ agencyId, ...link, tokenHash: hashToken(token) });
  return token;
}

/** Stops a person's unused links from working: one kind, or all of them. Answers whether any was. */
export async function cancelLinks(
  tx: TenantTx,
  userId: string,
  purpose?: AccountToken["purpose"],
): Promise<boolean> {
  const cancelled = await tx
    .update(accountTokens)
    .set({ usedAt: new Date() })
    .where(
      and(
        eq(accountTokens.userId, userId),
        purpose && eq(accountTokens.purpose, purpose),
        isNull(accountTokens.usedAt),
      ),
    )
    .returning({ id: accountTokens.id });
  return cancelled.length > 0;
}
