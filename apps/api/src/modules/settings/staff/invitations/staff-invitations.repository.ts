import { Inject, Injectable } from "@nestjs/common";
import {
  accountTokens,
  and,
  desc,
  eq,
  isForeignKeyViolation,
  isNull,
  joinedSql,
  not,
  recordAudit,
  sql,
  users,
  withTenant,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { STAFF_INVITATION_DAYS } from "../../../../core/auth/account-tokens/invitation/invitation-lifetimes";
import { issueInvitation } from "../../../../core/auth/account-tokens/invitation/issue-invitation.repository";
import { DB } from "../../../../core/database/database.module";

/** One email per person per minute, as for a forgotten password. */
const RESEND_AFTER_MS = 60 * 1000;

/** Why an account stays although its invitation is being taken back. */
export type KeptBy = "joined" | "in_use";

type ReissueOutcome = { kind: "sent"; token: string } | { kind: "joined" } | { kind: "too_soon" };

@Injectable()
export class StaffInvitationsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /**
   * A fresh link; the old one stops working. The row is locked, so a
   * deactivation at the same moment can't leave a working link behind.
   */
  async reissue(agencyId: string, id: string, actor: Actor): Promise<ReissueOutcome> {
    return withTenant(this.db, agencyId, async (tx) => {
      if (!(await lockInvited(tx, id, true))) return { kind: "joined" };
      const [last] = await tx
        .select({ sentAt: accountTokens.createdAt })
        .from(accountTokens)
        .where(
          and(
            eq(accountTokens.userId, id),
            eq(accountTokens.purpose, "invite"),
            // A cancelled link is no use to them, however recent.
            isNull(accountTokens.usedAt),
          ),
        )
        .orderBy(desc(accountTokens.createdAt))
        .limit(1);
      if (last && Date.now() - last.sentAt.getTime() < RESEND_AFTER_MS) return { kind: "too_soon" };
      const token = await issueInvitation(tx, agencyId, {
        userId: id,
        createdBy: actor.userId,
        days: STAFF_INVITATION_DAYS,
      });
      await recordAudit(tx, agencyId, actor, {
        action: "staff.invite_resent",
        targetType: "user",
        targetId: id,
      });
      return { kind: "sent", token };
    });
  }

  /** What would stop remove() from taking the account away, without doing it. */
  async keptBy(agencyId: string, id: string): Promise<KeptBy | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      if (!(await lockInvited(tx, id, false))) return "joined";
      return (await hasWork(tx, id)) ? "in_use" : null;
    });
  }

  /**
   * Places on teams go with the account. Work and conversations must not, so
   * someone who has any of those is left as they are.
   */
  async remove(agencyId: string, id: string, actor: Actor): Promise<KeptBy | null> {
    try {
      return await withTenant(this.db, agencyId, async (tx) => {
        const invited = await lockInvited(tx, id, false);
        if (!invited) return "joined";
        if (await hasWork(tx, id)) return "in_use";
        await recordAudit(tx, agencyId, actor, {
          action: "staff.invite_cancelled",
          targetType: "user",
          targetId: id,
          before: invited,
        });
        await tx.delete(users).where(eq(users.id, id));
        return null;
      });
    } catch (error) {
      if (isForeignKeyViolation(error)) return "in_use";
      throw error;
    }
  }
}

async function lockInvited(tx: TenantTx, id: string, onlyActive: boolean) {
  const [person] = await tx
    .select({ name: users.name, email: users.email })
    .from(users)
    .where(
      and(
        eq(users.id, id),
        eq(users.kind, "staff"),
        onlyActive ? eq(users.status, "active") : undefined,
        not(joinedSql(users)),
      ),
    )
    .for("update");
  return person ?? null;
}

/** What the database would delete along with the account, or leave without its person. */
async function hasWork(tx: TenantTx, id: string): Promise<boolean> {
  const { rows } = await tx.execute<{ has: boolean }>(sql`select
    exists (select 1 from phase_teammates where user_id = ${id})
    or exists (select 1 from content_teammates where user_id = ${id})
    or exists (select 1 from meetings where host_user_id = ${id})
    or exists (select 1 from chats where staff_user_id = ${id} or peer_user_id = ${id})
    or exists (select 1 from activity_reports where author_user_id = ${id}) as has`);
  return rows[0]!.has;
}
