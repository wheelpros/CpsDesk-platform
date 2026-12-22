import { Inject, Injectable, type OnModuleInit } from "@nestjs/common";
import { accountTokens, eq, sql, withTenant, type Db } from "@cpsdesk/db";
import { DB } from "../../../database/database.module";
import { MailService, type CarriedLink } from "../../../mail/mail.service";

/**
 * Whether the person's newest invitation email hasn't gone out. Names the
 * outer table in full, because drizzle leaves a single-table query's columns
 * unqualified and "id" would bind to the subquery's own table.
 */
export const invitationUndeliveredSql = sql<boolean>`exists (
  select 1 from account_tokens t
  where t.user_id = "users"."id" and t.purpose = 'invite'
    and t.used_at is null and t.undelivered_at is not null)`;

/** Keeps note of invitations the mail server didn't take, for the people who sent them. */
@Injectable()
export class InvitationDeliveryRepository implements OnModuleInit {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly mail: MailService,
  ) {}

  onModuleInit() {
    this.mail.onDelivery((link, isDelivered) => this.record(link, isDelivered));
  }

  private async record({ agencyId, tokenHash }: CarriedLink, isDelivered: boolean) {
    await withTenant(this.db, agencyId, (tx) =>
      tx
        .update(accountTokens)
        .set({ undeliveredAt: isDelivered ? null : new Date() })
        .where(eq(accountTokens.tokenHash, tokenHash)),
    );
  }
}
