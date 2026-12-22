import type { Locale } from "@cpsdesk/contracts";
import { clientAccounts, eq, sql, users, type TenantTx } from "@cpsdesk/db";
import { CLIENT_INVITATION_DAYS } from "../../../core/auth/account-tokens/invitation/invitation-lifetimes";
import { issueInvitation } from "../../../core/auth/account-tokens/invitation/issue-invitation.repository";

export interface NewClient {
  company: string;
  owner: { email: string; name: string; locale: Locale | null };
  invitedBy: string | null;
}

export type OpenClientOutcome =
  { kind: "opened"; clientId: string; token: string } | { kind: "email_taken" };

/**
 * A client account, its owner without a password, and the owner's invitation
 * link, inside the caller's transaction. Only the emailed link sets the first
 * password, so nobody opens an account with an address they can't read.
 */
export async function openClient(
  tx: TenantTx,
  agencyId: string,
  { company, owner, invitedBy }: NewClient,
): Promise<OpenClientOutcome> {
  const [taken] = await tx
    .select({ id: users.id })
    .from(users)
    .where(sql`lower(${users.email}) = lower(${owner.email})`);
  if (taken) return { kind: "email_taken" };

  const [account] = await tx
    .insert(clientAccounts)
    .values({ agencyId, name: company })
    .returning({ id: clientAccounts.id });
  const [person] = await tx
    .insert(users)
    .values({ agencyId, kind: "client", clientAccountId: account!.id, ...owner })
    .returning({ id: users.id });
  await tx
    .update(clientAccounts)
    .set({ ownerUserId: person!.id })
    .where(eq(clientAccounts.id, account!.id));
  const token = await issueInvitation(tx, agencyId, {
    userId: person!.id,
    createdBy: invitedBy,
    days: CLIENT_INVITATION_DAYS,
  });
  return { kind: "opened", clientId: account!.id, token };
}
