import { Inject, Injectable } from "@nestjs/common";
import {
  accountTokens,
  and,
  demoLinks,
  eq,
  gt,
  isNotNull,
  isNull,
  sql,
  users,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import { spendToken } from "../../../core/auth/account-tokens/spend-token.repository";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { hashToken, newToken } from "../../../core/auth/tokens";
import { DB } from "../../../core/database/database.module";
import type { DemoLinkRow } from "../links/link-state";

const withCode = (code: string) =>
  and(
    eq(demoLinks.codeHash, hashToken(code)),
    isNull(demoLinks.deleteRequestedAt),
    isNull(demoLinks.failedAt),
  );

/** How a visitor gets from their link, on the main demo, into their copy. */
@Injectable()
export class DemoEntryRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  findByCode(mainId: string, code: string): Promise<DemoLinkRow | null> {
    return withTenant(this.db, mainId, async (tx) => {
      const rows = await tx.select().from(demoLinks).where(withCode(code));
      return rows[0] ?? null;
    });
  }

  /**
   * Opens the link if it may be: the first time, its days start now. One
   * statement, so colleagues opening it together start them once.
   */
  open(mainId: string, code: string): Promise<DemoLinkRow | null> {
    return withTenant(this.db, mainId, async (tx) => {
      const firstEnd = sql`now() + make_interval(days => ${demoLinks.days})`;
      const rows = await tx
        .update(demoLinks)
        .set({
          openedAt: sql`coalesce(${demoLinks.openedAt}, now())`,
          endsAt: sql`case when ${demoLinks.openedAt} is null then ${firstEnd} else ${demoLinks.endsAt} end`,
          lastUsedAt: sql`now()`,
        })
        .where(
          and(
            withCode(code),
            isNotNull(demoLinks.readyAt),
            isNotNull(demoLinks.copyAgencyId),
            isNull(demoLinks.stoppedAt),
            gt(demoLinks.endsAt, sql`now()`),
          ),
        )
        .returning();
      return rows[0] ?? null;
    });
  }

  /**
   * A pass into the copy, as its Director. Unlike an emailed link it cancels
   * no other: colleagues may be on their way in at the same moment.
   */
  issuePass(copyId: string, seconds: number): Promise<string> {
    return withTenant(this.db, copyId, async (tx) => {
      const [director] = await tx
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.role, "director"), eq(users.status, "active")));
      const pass = newToken();
      await tx.insert(accountTokens).values({
        agencyId: copyId,
        userId: director!.id,
        purpose: "demo_entry",
        tokenHash: hashToken(pass),
        expiresAt: new Date(Date.now() + seconds * 1000),
      });
      return pass;
    });
  }

  /** Who the pass lets in, once; null when it is spent, too old or another copy's. */
  spendPass(copyId: string, pass: string): Promise<UserRow | null> {
    return withTenant(this.db, copyId, async (tx) => {
      const found = await spendToken(tx, hashToken(pass), "demo_entry");
      return found?.user ?? null;
    });
  }
}
