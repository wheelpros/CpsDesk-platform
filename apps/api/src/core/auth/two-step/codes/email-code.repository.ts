import { Inject, Injectable } from "@nestjs/common";
import { and, emailCodes, eq, gt, lt, withTenant, type Db } from "@cpsdesk/db";
import { DB } from "../../../database/database.module";

/** email_codes: at most one live code a person. Scoped to one agency. */
@Injectable()
export class EmailCodeRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Replaces the person's code. False when their last one was sent after `resendAfter`. */
  async replace(
    agencyId: string,
    code: { userId: string; codeHash: string; expiresAt: Date },
    resendAfter: Date,
  ): Promise<boolean> {
    const saved = await withTenant(this.db, agencyId, (tx) =>
      tx
        .insert(emailCodes)
        .values({ agencyId, ...code })
        .onConflictDoUpdate({
          target: [emailCodes.agencyId, emailCodes.userId],
          set: { codeHash: code.codeHash, expiresAt: code.expiresAt, sentAt: new Date() },
          setWhere: lt(emailCodes.sentAt, resendAfter),
        })
        .returning({ id: emailCodes.id }),
    );
    return saved.length > 0;
  }

  /** Uses the code up, so two requests with it can't both get through. */
  async spend(agencyId: string, userId: string, codeHash: string): Promise<boolean> {
    const spent = await withTenant(this.db, agencyId, (tx) =>
      tx
        .delete(emailCodes)
        .where(
          and(
            eq(emailCodes.userId, userId),
            eq(emailCodes.codeHash, codeHash),
            gt(emailCodes.expiresAt, new Date()),
          ),
        )
        .returning({ id: emailCodes.id }),
    );
    return spent.length > 0;
  }
}
