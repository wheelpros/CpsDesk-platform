import { Inject, Injectable } from "@nestjs/common";
import { PAGE_SIZE, type SharedFilesQuery } from "@cpsdesk/contracts";
import {
  and,
  count,
  desc,
  eq,
  ilike,
  libraryFiles,
  libraryShares,
  libraryViews,
  sql,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { containsPattern, offsetOf } from "../../../core/http/paging";
import { kindCounts } from "../file-view";
import { orderOf } from "../files/library-files.repository";
import type { ClientLibraryViewer } from "../library-viewer";

/** What was shared with a client account, as one of its people sees it. */
@Injectable()
export class SharedFilesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async page(agencyId: string, viewer: ClientLibraryViewer, query: SharedFilesQuery) {
    const isNew = sql<boolean>`not exists (select 1 from library_views v
      where v.file_id = "library_files"."id" and v.user_id = ${viewer.id})`;
    const base = eq(libraryShares.clientAccountId, viewer.clientAccountId);
    const where = and(
      base,
      query.kind ? eq(libraryFiles.kind, query.kind) : undefined,
      query.status === "new" ? isNew : undefined,
      query.q ? ilike(libraryFiles.name, containsPattern(query.q)) : undefined,
    );
    const order =
      query.sort === "newest"
        ? [desc(libraryShares.sharedAt), desc(libraryFiles.id)]
        : orderOf(query.sort);
    return withTenant(this.db, agencyId, async (tx) => {
      const rows = await tx
        .select({ file: libraryFiles, sharedAt: libraryShares.sharedAt, isNew })
        .from(libraryShares)
        .innerJoin(libraryFiles, eq(libraryFiles.id, libraryShares.fileId))
        .where(where)
        .orderBy(...order)
        .limit(PAGE_SIZE)
        .offset(offsetOf(query.page));
      const [total] = await tx
        .select({ n: count() })
        .from(libraryShares)
        .innerJoin(libraryFiles, eq(libraryFiles.id, libraryShares.fileId))
        .where(where);
      const kinds = await tx
        .select({ kind: libraryFiles.kind, n: count() })
        .from(libraryShares)
        .innerJoin(libraryFiles, eq(libraryFiles.id, libraryShares.fileId))
        .where(base)
        .groupBy(libraryFiles.kind);
      return { rows, total: total!.n, kinds: kindCounts(kinds) };
    });
  }

  /** The person has opened the file, so it is no longer new to them. */
  async markSeen(agencyId: string, viewer: ClientLibraryViewer, fileId: string): Promise<void> {
    await withTenant(this.db, agencyId, (tx) =>
      tx.insert(libraryViews).values({ agencyId, fileId, userId: viewer.id }).onConflictDoNothing(),
    );
  }
}
