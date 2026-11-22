import { Inject, Injectable } from "@nestjs/common";
import type { UpdateMyProfile } from "@cpsdesk/contracts";
import {
  clientAccounts,
  eq,
  recordAudit,
  userPhotos,
  users,
  withTenant,
  type Actor,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../core/database/database.module";

type UserRow = typeof users.$inferSelect;
type AccountRow = typeof clientAccounts.$inferSelect;

export interface MyProfileRecord {
  user: UserRow;
  account: AccountRow | null;
  photoSha256: string | null;
}

/** The signed-in person's own row, and their company's when they own it. */
@Injectable()
export class MyProfileRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async find(agencyId: string, userId: string): Promise<MyProfileRecord | null> {
    const rows = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ user: users, account: clientAccounts, photoSha256: userPhotos.sha256 })
        .from(users)
        .leftJoin(clientAccounts, eq(clientAccounts.id, users.clientAccountId))
        .leftJoin(userPhotos, eq(userPhotos.userId, users.id))
        .where(eq(users.id, userId)),
    );
    return rows[0] ?? null;
  }

  /** `ownedAccountId` is set only when the person owns the account whose details they send. */
  async update(
    agencyId: string,
    userId: string,
    input: UpdateMyProfile,
    ownedAccountId: string | null,
    actor: Actor,
  ): Promise<void> {
    await withTenant(this.db, agencyId, async (tx) => {
      await tx
        .update(users)
        .set({ name: input.name, phone: input.phone, whatsapp: input.whatsapp })
        .where(eq(users.id, userId));
      if (ownedAccountId && input.company) {
        await tx
          .update(clientAccounts)
          .set({ website: input.company.website, description: input.company.description })
          .where(eq(clientAccounts.id, ownedAccountId));
      }
      await recordAudit(tx, agencyId, actor, {
        action: "profile.updated",
        targetType: "user",
        targetId: userId,
        after: input,
      });
    });
  }
}
