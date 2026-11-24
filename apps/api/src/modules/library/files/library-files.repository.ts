import { Inject, Injectable } from "@nestjs/common";
import { PAGE_SIZE, type LibraryQuery, type TeamAudience } from "@cpsdesk/contracts";
import {
  and,
  asc,
  clientAccounts,
  count,
  desc,
  eq,
  ilike,
  inArray,
  libraryFiles,
  libraryFolders,
  libraryShares,
  libraryTeamShares,
  recordAudit,
  sql,
  users,
  withTenant,
  type Actor,
  type Db,
  type SQL,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { containsPattern, offsetOf } from "../../../core/http/paging";
import { fileFields, kindCounts, type LibraryFileRow, type NamedRow } from "../file-view";
import { inLibrary, openableBy, ownFile, sharedByColleague } from "../library-scope";
import type { LibraryViewer, StaffLibraryViewer } from "../library-viewer";

export interface LibraryFileRecord {
  file: LibraryFileRow;
  owner: NamedRow;
  folder: NamedRow | null;
  people: NamedRow[];
  clients: NamedRow[];
}

export type NewLibraryFile = Omit<LibraryFileRow, "id" | "agencyId" | "createdAt">;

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
    const where = and(
      base,
      query.kind ? eq(libraryFiles.kind, query.kind) : undefined,
      query.status ? withStatus(query.status, viewer) : undefined,
      query.client ? and(ownFile(viewer), sharedWith(query.client)) : undefined,
      query.q ? ilike(libraryFiles.name, containsPattern(query.q)) : undefined,
    );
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

  async ownsFolder(agencyId: string, ownerId: string, folderId: string): Promise<boolean> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [folder] = await tx
        .select({ id: libraryFolders.id })
        .from(libraryFolders)
        .where(and(eq(libraryFolders.id, folderId), eq(libraryFolders.ownerUserId, ownerId)));
      return Boolean(folder);
    });
  }

  async add(
    agencyId: string,
    file: NewLibraryFile,
    people: readonly string[],
    actor: Actor,
  ): Promise<string> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [row] = await tx
        .insert(libraryFiles)
        .values({ ...file, agencyId })
        .returning({ id: libraryFiles.id });
      await replacePeople(tx, agencyId, row!.id, people);
      await recordAudit(tx, agencyId, actor, {
        action: "library.file_uploaded",
        targetType: "library_file",
        targetId: row!.id,
        after: { name: file.name, size: file.sizeBytes, team: file.teamAccess, people },
      });
      return row!.id;
    });
  }

  async update(
    agencyId: string,
    before: LibraryFileRow,
    change: { name?: string; folderId?: string | null },
    actor: Actor,
  ): Promise<void> {
    await withTenant(this.db, agencyId, async (tx) => {
      await tx.update(libraryFiles).set(change).where(eq(libraryFiles.id, before.id));
      await recordAudit(tx, agencyId, actor, {
        action: "library.file_changed",
        targetType: "library_file",
        targetId: before.id,
        before: { name: before.name, folderId: before.folderId },
        after: change,
      });
    });
  }

  /** Who on the team sees the file from now on. */
  async setTeam(
    agencyId: string,
    file: LibraryFileRow,
    team: TeamAudience,
    actor: Actor,
  ): Promise<void> {
    await withTenant(this.db, agencyId, async (tx) => {
      await tx
        .update(libraryFiles)
        .set({ teamAccess: team.access })
        .where(eq(libraryFiles.id, file.id));
      await replacePeople(tx, agencyId, file.id, team.userIds);
      await recordAudit(tx, agencyId, actor, {
        action: "library.team_changed",
        targetType: "library_file",
        targetId: file.id,
        before: { access: file.teamAccess },
        after: team,
      });
    });
  }

  /** Removes the row; returns the object keys to erase after the commit. */
  async remove(agencyId: string, file: LibraryFileRow, actor: Actor): Promise<string[]> {
    return withTenant(this.db, agencyId, async (tx) => {
      await tx.delete(libraryFiles).where(eq(libraryFiles.id, file.id));
      await recordAudit(tx, agencyId, actor, {
        action: "library.file_deleted",
        targetType: "library_file",
        targetId: file.id,
        before: { name: file.name, size: file.sizeBytes },
      });
      return [file.storageKey, file.previewKey].filter((key): key is string => key !== null);
    });
  }

  async recordDownload(agencyId: string, file: LibraryFileRow, actor: Actor): Promise<void> {
    await withTenant(this.db, agencyId, (tx) =>
      recordAudit(tx, agencyId, actor, {
        action: "library.file_downloaded",
        targetType: "library_file",
        targetId: file.id,
        after: { name: file.name },
      }),
    );
  }
}

const sharedWith = (clientAccountId: string) =>
  sql`exists (select 1 from library_shares sh
    where sh.file_id = "library_files"."id" and sh.client_account_id = ${clientAccountId})`;

const sharedWithAnyClient = sql`exists (select 1 from library_shares sh
  where sh.file_id = "library_files"."id")`;

function withStatus(status: NonNullable<LibraryQuery["status"]>, viewer: StaffLibraryViewer) {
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

async function replacePeople(
  tx: TenantTx,
  agencyId: string,
  fileId: string,
  userIds: readonly string[],
) {
  await tx.delete(libraryTeamShares).where(eq(libraryTeamShares.fileId, fileId));
  if (!userIds.length) return;
  await tx
    .insert(libraryTeamShares)
    .values(userIds.map((userId) => ({ agencyId, fileId, userId })));
}

/** Each file with its owner, folder and audience, in a fixed number of queries. */
async function withAudience(
  tx: TenantTx,
  files: readonly LibraryFileRow[],
): Promise<LibraryFileRecord[]> {
  if (!files.length) return [];
  const ids = files.map((file) => file.id);
  const owners = await tx
    .select({ id: users.id, name: users.name })
    .from(users)
    .where(
      inArray(
        users.id,
        files.map((file) => file.ownerUserId),
      ),
    );
  const folderIds = files.flatMap((file) => file.folderId ?? []);
  const folders = folderIds.length
    ? await tx
        .select({ id: libraryFolders.id, name: libraryFolders.name })
        .from(libraryFolders)
        .where(inArray(libraryFolders.id, folderIds))
    : [];
  const people = await tx
    .select({ fileId: libraryTeamShares.fileId, id: users.id, name: users.name })
    .from(libraryTeamShares)
    .innerJoin(users, eq(users.id, libraryTeamShares.userId))
    .where(inArray(libraryTeamShares.fileId, ids))
    .orderBy(asc(users.name));
  const clients = await tx
    .select({
      fileId: libraryShares.fileId,
      id: clientAccounts.id,
      name: clientAccounts.name,
    })
    .from(libraryShares)
    .innerJoin(clientAccounts, eq(clientAccounts.id, libraryShares.clientAccountId))
    .where(inArray(libraryShares.fileId, ids))
    .orderBy(asc(clientAccounts.name));
  const named = ({ id, name }: NamedRow): NamedRow => ({ id, name });
  return files.map((file) => ({
    file,
    owner: owners.find((owner) => owner.id === file.ownerUserId)!,
    folder: folders.find((folder) => folder.id === file.folderId) ?? null,
    people: people.filter((row) => row.fileId === file.id).map(named),
    clients: clients.filter((row) => row.fileId === file.id).map(named),
  }));
}

/** The staff view of a record: a colleague's file names its owner and nothing else. */
export function toLibraryFile(record: LibraryFileRecord, viewer: StaffLibraryViewer) {
  const { file, owner } = record;
  const mine = file.ownerUserId === viewer.id;
  return {
    ...fileFields(file),
    createdAt: file.createdAt.toISOString(),
    mine,
    owner,
    folder: mine ? record.folder : null,
    team: mine ? { access: file.teamAccess, people: record.people } : null,
    clients: mine ? record.clients : [],
  };
}
