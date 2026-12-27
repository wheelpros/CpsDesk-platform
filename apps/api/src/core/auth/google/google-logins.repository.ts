import { Inject, Injectable } from "@nestjs/common";
import { and, eq, gt, isNull, oauthLogins, users, withTenant, type Db } from "@cpsdesk/db";
import { DB } from "../../database/database.module";
import { cancelLinks } from "../account-tokens/issue-account-token.repository";

export type GoogleLoginRow = typeof oauthLogins.$inferSelect;

export interface NewGoogleLogin {
  stateHash: string;
  browserHash: string;
  codeVerifier: string;
  nonce: string;
  returnOrigin: string;
  redirectPath: string;
  invitedUserId: string | null;
  expiresAt: Date;
}

/** oauth_logins, plus the linking Google sign-in needs. One agency per call. */
@Injectable()
export class GoogleLoginsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async create(agencyId: string, login: NewGoogleLogin): Promise<void> {
    await withTenant(this.db, agencyId, (tx) =>
      tx.insert(oauthLogins).values({ agencyId, provider: "google", ...login }),
    );
  }

  /** A started, unexpired attempt that Google hasn't answered yet. */
  async findPendingByState(agencyId: string, stateHash: string): Promise<GoogleLoginRow | null> {
    const rows = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select()
        .from(oauthLogins)
        .where(
          and(
            eq(oauthLogins.stateHash, stateHash),
            isNull(oauthLogins.handoffHash),
            isNull(oauthLogins.usedAt),
            gt(oauthLogins.expiresAt, new Date()),
          ),
        ),
    );
    return rows[0] ?? null;
  }

  /** Records who Google said it was and the one-time code that brings them back. */
  async approve(
    agencyId: string,
    loginId: string,
    approval: { userId: string; googleSubject: string; handoffHash: string },
  ): Promise<void> {
    await withTenant(this.db, agencyId, async (tx) => {
      // Signing in with Google joins the agency too, so an invitation has done its work.
      await cancelLinks(tx, approval.userId, "invite");
      await tx
        .update(users)
        .set({ googleSubject: approval.googleSubject })
        .where(and(eq(users.id, approval.userId), isNull(users.googleSubject)));
      await tx
        .update(oauthLogins)
        .set({ userId: approval.userId, handoffHash: approval.handoffHash })
        .where(eq(oauthLogins.id, loginId));
    });
  }

  /** Records someone without an account, and the one-time code that brings them back to ask for one. */
  async approveNewcomer(
    agencyId: string,
    loginId: string,
    newcomer: { newcomerEmail: string; newcomerName: string | null; handoffHash: string },
  ): Promise<void> {
    await withTenant(this.db, agencyId, (tx) =>
      tx.update(oauthLogins).set(newcomer).where(eq(oauthLogins.id, loginId)),
    );
  }

  /**
   * Uses up an approved attempt, once: two requests with the same code can't
   * both get a row back.
   */
  async consume(agencyId: string, handoffHash: string): Promise<GoogleLoginRow | null> {
    const rows = await withTenant(this.db, agencyId, (tx) =>
      tx
        .update(oauthLogins)
        .set({ usedAt: new Date() })
        .where(
          and(
            eq(oauthLogins.handoffHash, handoffHash),
            isNull(oauthLogins.usedAt),
            gt(oauthLogins.expiresAt, new Date()),
          ),
        )
        .returning(),
    );
    return rows[0] ?? null;
  }
}
