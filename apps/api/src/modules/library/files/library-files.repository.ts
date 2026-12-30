import { Inject, Injectable } from "@nestjs/common";
import {
  PAGE_SIZE,
  type LibraryQuery,
  type LibraryStatus,
  type LibraryStatusCounts,
} from "@cpsdesk/contracts";
import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  libraryFiles,
  libraryFolders,
  sql,
  withTenant,
  type Db,
  type SQL,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { containsPattern, offsetOf } from "../../../core/http/paging";
import { kindCounts, type LibraryFileRow, type NamedRow } from "../file-view";
import { inLibrary, openableBy, ownFile, sharedByColleague } from "../library-scope";
import type { LibraryViewer, StaffLibraryViewer } from "../library-viewer";
import { withAudience, type LibraryFileRecord } from "./file-audience.repository";

export function orderOf(sort: LibraryQuery["sort"]): SQL[] {
  switch (sort) {
    case "newest":
      return [desc(libraryFiles.createdAt), desc(libraryFiles.id)];
    case "name":
      return [asc(sql`lower(${libraryFiles.name})`), asc(libraryFiles.id)];
    case "largest":
      return [desc(libraryFiles.sizeBytes), desc(libraryFiles.id)];
  }
}

/** library_files and who they are shared with. Every query runs inside the agency's transaction. */
@Injectable()
export class LibraryFilesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async page(agencyId: string, viewer: StaffLibraryViewer, query: LibraryQuery) {
    const base = and(
      inLibrary(viewer),
      query.folder ? and(ownFile(viewer), eq(libraryFiles.folderId, query.folder)) : undefined,
    );
    const found = and(
      base,
      query.kind ? eq(libraryFiles.kind, query.kind) : undefined,
      query.client ? and(ownFile(viewer), sharedWith(query.client)) : undefined,
      query.q ? ilike(libraryFiles.name, containsPattern(query.q)) : undefined,
    );
    const where = and(found, query.status ? withStatus(query.status, viewer) : undefined);
    return withTenant(this.db, agencyId, async (tx) => {
      const rows = await tx
        .select()
        .from(libraryFiles)
        .where(where)
        .orderBy(...orderOf(query.sort))
        .limit(PAGE_SIZE)
        .offset(offsetOf(query.page));
      const [total] = await tx.select({ n: count() }).from(libraryFiles).where(where);
      const kinds = await tx
        .select({ kind: libraryFiles.kind, n: count() })
        .from(libraryFiles)
        .where(base)
        .groupBy(libraryFiles.kind);
      return {
        records: await withAudience(tx, rows),
        total: total!.n,
        kinds: kindCounts(kinds),
        counts: await statusCounts(tx, found, viewer),
      };
    });
  }

  async findOwn(
    agencyId: string,
    viewer: StaffLibraryViewer,
    id: string,
  ): Promise<LibraryFileRecord | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const rows = await tx
        .select()
        .from(libraryFiles)
        .where(and(eq(libraryFiles.id, id), ownFile(viewer)));
      const [record] = await withAudience(tx, rows);
      return record ?? null;
    });
  }

  /** The file, if the viewer may look at it and download it. */
  async findOpenable(
    agencyId: string,
    viewer: LibraryViewer,
    id: string,
  ): Promise<LibraryFileRow | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [file] = await tx
        .select()
        .from(libraryFiles)
        .where(and(eq(libraryFiles.id, id), openableBy(viewer)));
      return file ?? null;
    });
  }

  async ownFolder(agencyId: string, ownerId: string, folderId: string): Promise<NamedRow | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [folder] = await tx
        .select({ id: libraryFolders.id, name: libraryFolders.name })
        .from(libraryFolders)
        .where(and(eq(libraryFolders.id, folderId), eq(libraryFolders.ownerUserId, ownerId)));
      return folder ?? null;
    });
  }
}

const sharedWith = (clientAccountId: string) =>
  sql`exists (select 1 from library_shares sh
    where sh.file_id = "library_files"."id" and sh.client_account_id = ${clientAccountId})`;

const sharedWithAnyClient = sql`exists (select 1 from library_shares sh
  where sh.file_id = "library_files"."id")`;

async function statusCounts(
  tx: TenantTx,
  found: SQL | undefined,
  viewer: StaffLibraryViewer,
): Promise<LibraryStatusCounts> {
  const inStatus = (status: LibraryStatus) =>
    sql<number>`(count(*) filter (where ${withStatus(status, viewer)}))::integer`;
  const [counts] = await tx
    .select({
      private: inStatus("private"),
      team: inStatus("team"),
      clients: inStatus("clients"),
      from_team: inStatus("from_team"),
    })
    .from(libraryFiles)
    .where(found);
  return counts!;
}

function withStatus(status: LibraryStatus, viewer: StaffLibraryViewer) {
  switch (status) {
    case "private":
      return and(
        ownFile(viewer),
        eq(libraryFiles.teamAccess, "none"),
        sql`not ${sharedWithAnyClient}`,
      );
    case "team":
      return and(ownFile(viewer), sql`${libraryFiles.teamAccess} <> 'none'`);
    case "clients":
      return and(ownFile(viewer), sharedWithAnyClient);
    case "from_team":
      return sharedByColleague(viewer);
  }
}
