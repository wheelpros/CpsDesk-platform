import { Inject, Injectable } from "@nestjs/common";
import { LIBRARY_FOLDER_LIMIT } from "@cpsdesk/contracts";
import {
  and,
  asc,
  count,
  eq,
  libraryFiles,
  libraryFolders,
  ne,
  recordAudit,
  sql,
  users,
  withTenant,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { folderExists } from "./folder-errors";

export interface FolderRow {
  id: string;
  name: string;
  files: number;
  lastFileAt: Date | null;
}

/** One change to a person's folders at a time, so two can't both take the last place or the same name. */
async function lockOwner(tx: TenantTx, ownerId: string): Promise<void> {
  await tx.select({ id: users.id }).from(users).where(eq(users.id, ownerId)).for("update");
}

/** Two folders of one person can't share a name, however it is capitalised. */
async function refuseTakenName(tx: TenantTx, ownerId: string, name: string, renaming?: string) {
  const [taken] = await tx
    .select({ id: libraryFolders.id })
    .from(libraryFolders)
    .where(
      and(
        eq(libraryFolders.ownerUserId, ownerId),
        sql`lower(${libraryFolders.name}) = lower(${name})`,
        renaming ? ne(libraryFolders.id, renaming) : undefined,
      ),
    )
    .limit(1);
  if (taken) throw folderExists();
}

/** One person's folders. Every query names the owner, so nobody reaches another's. */
@Injectable()
export class LibraryFoldersRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async list(agencyId: string, ownerId: string): Promise<FolderRow[]> {
    return withTenant(this.db, agencyId, (tx) =>
      tx
        .select({
          id: libraryFolders.id,
          name: libraryFolders.name,
          files: count(libraryFiles.id),
          lastFileAt: sql<Date | null>`max(${libraryFiles.createdAt})`.mapWith(
            (value: string | Date) => new Date(value),
          ),
        })
        .from(libraryFolders)
        .leftJoin(libraryFiles, eq(libraryFiles.folderId, libraryFolders.id))
        .where(eq(libraryFolders.ownerUserId, ownerId))
        .groupBy(libraryFolders.id)
        .orderBy(asc(sql`lower(${libraryFolders.name})`), asc(libraryFolders.id)),
    );
  }

  /** The new folder's id, or null when this person has as many as they may. */
  async create(
    agencyId: string,
    ownerId: string,
    name: string,
    actor: Actor,
  ): Promise<string | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      await lockOwner(tx, ownerId);
      const [existing] = await tx
        .select({ n: count() })
        .from(libraryFolders)
        .where(eq(libraryFolders.ownerUserId, ownerId));
      if (existing!.n >= LIBRARY_FOLDER_LIMIT) return null;
      await refuseTakenName(tx, ownerId, name);
      const [folder] = await tx
        .insert(libraryFolders)
        .values({ agencyId, ownerUserId: ownerId, name })
        .returning({ id: libraryFolders.id });
      await recordAudit(tx, agencyId, actor, {
        action: "library.folder_created",
        targetType: "library_folder",
        targetId: folder!.id,
        after: { name },
      });
      return folder!.id;
    });
  }

  async rename(
    agencyId: string,
    ownerId: string,
    id: string,
    name: string,
    actor: Actor,
  ): Promise<boolean> {
    return withTenant(this.db, agencyId, async (tx) => {
      await lockOwner(tx, ownerId);
      await refuseTakenName(tx, ownerId, name, id);
      const [renamed] = await tx
        .update(libraryFolders)
        .set({ name })
        .where(and(eq(libraryFolders.id, id), eq(libraryFolders.ownerUserId, ownerId)))
        .returning({ id: libraryFolders.id });
      if (!renamed) return false;
      await recordAudit(tx, agencyId, actor, {
        action: "library.folder_renamed",
        targetType: "library_folder",
        targetId: id,
        after: { name },
      });
      return true;
    });
  }

  /** Its files stay, at the top level. */
  async remove(agencyId: string, ownerId: string, id: string, actor: Actor): Promise<boolean> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [removed] = await tx
        .delete(libraryFolders)
        .where(and(eq(libraryFolders.id, id), eq(libraryFolders.ownerUserId, ownerId)))
        .returning({ name: libraryFolders.name });
      if (!removed) return false;
      await recordAudit(tx, agencyId, actor, {
        action: "library.folder_deleted",
        targetType: "library_folder",
        targetId: id,
        label: removed.name,
        before: { name: removed.name },
      });
      return true;
    });
  }
}
