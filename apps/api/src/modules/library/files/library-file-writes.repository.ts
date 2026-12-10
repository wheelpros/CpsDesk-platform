import { Inject, Injectable } from "@nestjs/common";
import type { TeamAudience } from "@cpsdesk/contracts";
import {
  eq,
  libraryFiles,
  libraryTeamShares,
  recordAudit,
  withTenant,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import type { LibraryFileRow } from "../file-view";

export type NewLibraryFile = Omit<LibraryFileRow, "id" | "agencyId" | "createdAt">;

/** Changes to library files and who on the team sees them. Every query runs inside the agency's transaction. */
@Injectable()
export class LibraryFileWritesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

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
        label: file.name,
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
