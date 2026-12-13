import { accountTokens, and, eq, isNull, type TenantTx } from "@cpsdesk/db";
import { hashToken, newToken } from "../../tokens";

const DAY_MS = 24 * 60 * 60 * 1000;

/** A client's teammate has three days, as in the original portal. */
export const TEAMMATE_INVITATION_DAYS = 3;
/** Staff, and a client staff brought in, get a week. */
export const CLIENT_INVITATION_DAYS = 7;
export const STAFF_INVITATION_DAYS = 7;

/**
 * Issues a fresh invitation link inside the caller's transaction, so the
 * person, their seat and their link appear together. Any earlier link stops
 * working. Returns the secret for the email; only its hash is stored.
 */
export async function issueInvitation(
  tx: TenantTx,
  agencyId: string,
  invite: { userId: string; createdBy: string | null; days: number },
): Promise<string> {
  await tx
    .update(accountTokens)
    .set({ usedAt: new Date() })
    .where(
      and(
        eq(accountTokens.userId, invite.userId),
        eq(accountTokens.purpose, "invite"),
        isNull(accountTokens.usedAt),
      ),
    );
  const token = newToken();
  await tx.insert(accountTokens).values({
    agencyId,
    userId: invite.userId,
    purpose: "invite",
    tokenHash: hashToken(token),
    createdBy: invite.createdBy,
    expiresAt: new Date(Date.now() + invite.days * DAY_MS),
  });
  return token;
}
