import { Inject, Injectable } from "@nestjs/common";
import type { Locale } from "@cpsdesk/contracts";
import { and, eq, isNotNull, users, withTenant, type Db } from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";

export interface LeadRecipient {
  id: string;
  email: string;
  locale: Locale | null;
}

/** Who hears about a new lead: the inquiry's owner, while they can sign in. */
@Injectable()
export class LeadRecipientRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async ownerOf(agencyId: string, userId: string): Promise<LeadRecipient | null> {
    const [owner] = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ id: users.id, email: users.email, locale: users.locale })
        .from(users)
        .where(
          and(eq(users.id, userId), eq(users.status, "active"), isNotNull(users.passwordHash)),
        ),
    );
    return owner ?? null;
  }
}
