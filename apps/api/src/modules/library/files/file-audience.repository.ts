import {
  asc,
  clientAccounts,
  eq,
  inArray,
  libraryFolders,
  libraryShares,
  libraryTeamShares,
  users,
  type TenantTx,
} from "@cpsdesk/db";
import type { LibraryFileRow, NamedRow } from "../file-view";

export interface LibraryFileRecord {
  file: LibraryFileRow;
  owner: NamedRow;
  folder: NamedRow | null;
  people: NamedRow[];
  clients: NamedRow[];
}

/** Each file with its owner, folder and audience, in a fixed number of queries. */
export async function withAudience(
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
