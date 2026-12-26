import { Inject, Injectable } from "@nestjs/common";
import {
  isUniqueViolation,
  eq,
  recordAudit,
  sql,
  users,
  withTenant,
  type Actor,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../database/database.module";
import type { UserRow } from "../../sessions/sessions.repository";
import { cancelLinks } from "../issue-account-token.repository";
import { spendToken } from "../spend-token.repository";

export type ConfirmOutcome =
  /** The person as they were, so the old address can be told. */
  { kind: "changed"; before: UserRow } | { kind: "gone" } | { kind: "taken" };

@Injectable()
export class EmailChangeRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /**
   * Spends the link and moves the account to the address it proved. Links sent
   * to the old address stop, and the Google account that had it is forgotten.
   */
  async confirm(agencyId: string, tokenHash: string, actor: Actor): Promise<ConfirmOutcome> {
    try {
      return await withTenant(this.db, agencyId, async (tx) => {
        const found = await spendToken(tx, tokenHash, "email_change");
        if (!found) return { kind: "gone" };
        const { user, token } = found;
        const email = token.newEmail!;
        await tx
          .update(users)
          .set({ email, googleSubject: null, version: sql`${users.version} + 1` })
          .where(eq(users.id, user.id));
        await cancelLinks(tx, user.id);
        await recordAudit(
          tx,
          agencyId,
          { ...actor, userId: user.id },
          {
            action: "auth.email_confirmed",
            targetType: "user",
            targetId: user.id,
            before: { email: user.email },
            after: { email },
          },
        );
        return { kind: "changed", before: user };
      });
    } catch (error) {
      if (isUniqueViolation(error)) return { kind: "taken" };
      throw error;
    }
  }
}
