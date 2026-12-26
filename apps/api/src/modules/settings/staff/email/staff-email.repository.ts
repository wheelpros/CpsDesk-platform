import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  eq,
  isUniqueViolation,
  joinedSql,
  not,
  recordAudit,
  sql,
  users,
  withTenant,
  type Actor,
  type Db,
} from "@cpsdesk/db";
import { STAFF_INVITATION_DAYS } from "../../../../core/auth/account-tokens/invitation/invitation-lifetimes";
import { issueInvitation } from "../../../../core/auth/account-tokens/invitation/issue-invitation.repository";
import { cancelLinks } from "../../../../core/auth/account-tokens/issue-account-token.repository";
import { DB } from "../../../../core/database/database.module";

type CorrectOutcome =
  { kind: "corrected"; token: string } | { kind: "joined" } | { kind: "email_taken" };

@Injectable()
export class StaffEmailRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** For someone who hasn't joined: the new address gets a new link, and the old link stops. */
  async correctInvited(
    agencyId: string,
    id: string,
    email: string,
    actor: Actor,
  ): Promise<CorrectOutcome> {
    try {
      return await withTenant(this.db, agencyId, async (tx) => {
        const [before] = await tx
          .select({ email: users.email })
          .from(users)
          .where(and(eq(users.id, id), eq(users.status, "active"), not(joinedSql(users))))
          .for("update");
        if (!before) return { kind: "joined" };
        await tx
          .update(users)
          .set({ email, version: sql`${users.version} + 1` })
          .where(eq(users.id, id));
        const token = await issueInvitation(tx, agencyId, {
          userId: id,
          createdBy: actor.userId,
          days: STAFF_INVITATION_DAYS,
        });
        await recordAudit(tx, agencyId, actor, {
          action: "staff.email_changed",
          targetType: "user",
          targetId: id,
          before,
          after: { email },
        });
        return { kind: "corrected", token };
      });
    } catch (error) {
      if (isUniqueViolation(error)) return { kind: "email_taken" };
      throw error;
    }
  }

  async cancelChange(agencyId: string, id: string, actor: Actor): Promise<void> {
    await withTenant(this.db, agencyId, async (tx) => {
      if (!(await cancelLinks(tx, id, "email_change"))) return;
      await recordAudit(tx, agencyId, actor, {
        action: "staff.email_change_cancelled",
        targetType: "user",
        targetId: id,
      });
    });
  }
}
