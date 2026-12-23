import type { TenantTx } from "@cpsdesk/db";
import { issueAccountToken } from "../issue-account-token.repository";

const DAY_MS = 24 * 60 * 60 * 1000;

/** An invitation link, in the transaction that adds the person and their seat. */
export function issueInvitation(
  tx: TenantTx,
  agencyId: string,
  invite: { userId: string; createdBy: string | null; days: number },
): Promise<string> {
  return issueAccountToken(tx, agencyId, {
    userId: invite.userId,
    purpose: "invite",
    createdBy: invite.createdBy,
    expiresAt: new Date(Date.now() + invite.days * DAY_MS),
  });
}
