import { Inject, Injectable } from "@nestjs/common";
import { PAGE_SIZE } from "@cpsdesk/contracts";
import {
  count,
  desc,
  eq,
  libraryFiles,
  libraryShares,
  users,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { offsetOf } from "../../../core/http/paging";

/** Files shared with one client, whoever on the team shared them. */
@Injectable()
export class ClientFilesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async page(agencyId: string, clientAccountId: string, page: number) {
    const where = eq(libraryShares.clientAccountId, clientAccountId);
    return withTenant(this.db, agencyId, async (tx) => {
      const rows = await tx
        .select({
          file: libraryFiles,
          sharedAt: libraryShares.sharedAt,
          owner: { id: users.id, name: users.name },
        })
        .from(libraryShares)
        .innerJoin(libraryFiles, eq(libraryFiles.id, libraryShares.fileId))
        .innerJoin(users, eq(users.id, libraryFiles.ownerUserId))
        .where(where)
        .orderBy(desc(libraryShares.sharedAt), desc(libraryFiles.id))
        .limit(PAGE_SIZE)
        .offset(offsetOf(page));
      const [total] = await tx.select({ n: count() }).from(libraryShares).where(where);
      return { rows, total: total!.n };
    });
  }
}
