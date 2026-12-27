import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  asc,
  clientAccounts,
  eq,
  inArray,
  joinedSql,
  libraryFiles,
  libraryShares,
  ne,
  recordAudit,
  sql,
  users,
  withTenant,
  type Actor,
  type Db,
} from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { DB } from "../../../core/database/database.module";
import type { NamedRow } from "../file-view";
import { clientInReach, ownFile } from "../library-scope";
import type { StaffLibraryViewer } from "../library-viewer";

export interface NewShare {
  fileId: string;
  clientAccountId: string;
}

/** Which clients and colleagues files are shared with. */
@Injectable()
export class LibraryAudienceRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async activeStaff(agencyId: string, exceptId: string): Promise<UserRow[]> {
    return withTenant(this.db, agencyId, (tx) =>
      tx
        .select()
        .from(users)
        .where(and(eq(users.kind, "staff"), eq(users.status, "active"), ne(users.id, exceptId)))
        .orderBy(asc(sql`lower(${users.name})`), asc(users.id)),
    );
  }

  async clientsInReach(agencyId: string, viewer: StaffLibraryViewer): Promise<NamedRow[]> {
    return withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ id: clientAccounts.id, name: clientAccounts.name })
        .from(clientAccounts)
        .where(clientInReach(viewer))
        .orderBy(asc(sql`lower(${clientAccounts.name})`), asc(clientAccounts.id)),
    );
  }

  /** Of these files, the ones the viewer owns. */
  async ownedAmong(
    agencyId: string,
    viewer: StaffLibraryViewer,
    fileIds: readonly string[],
  ): Promise<NamedRow[]> {
    return withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ id: libraryFiles.id, name: libraryFiles.name })
        .from(libraryFiles)
        .where(and(inArray(libraryFiles.id, [...fileIds]), ownFile(viewer))),
    );
  }

  /** Adds the shares that weren't there; returns only those, so nobody is told twice. */
  async share(agencyId: string, shares: readonly NewShare[], actor: Actor): Promise<NewShare[]> {
    if (!shares.length) return [];
    return withTenant(this.db, agencyId, async (tx) => {
      const added = await tx
        .insert(libraryShares)
        .values(shares.map((share) => ({ ...share, agencyId })))
        .onConflictDoNothing()
        .returning({
          fileId: libraryShares.fileId,
          clientAccountId: libraryShares.clientAccountId,
        });
      for (const share of added) {
        await recordAudit(tx, agencyId, actor, {
          action: "library.shared_with_client",
          targetType: "library_file",
          targetId: share.fileId,
          after: { clientAccountId: share.clientAccountId },
        });
      }
      return added;
    });
  }

  async isShared(agencyId: string, share: NewShare): Promise<boolean> {
    const [row] = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ fileId: libraryShares.fileId })
        .from(libraryShares)
        .where(
          and(
            eq(libraryShares.fileId, share.fileId),
            eq(libraryShares.clientAccountId, share.clientAccountId),
          ),
        ),
    );
    return Boolean(row);
  }

  /** Whether there was a share to stop. */
  async stop(agencyId: string, share: NewShare, actor: Actor): Promise<boolean> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [gone] = await tx
        .delete(libraryShares)
        .where(
          and(
            eq(libraryShares.fileId, share.fileId),
            eq(libraryShares.clientAccountId, share.clientAccountId),
          ),
        )
        .returning({ fileId: libraryShares.fileId });
      if (!gone) return false;
      await recordAudit(tx, agencyId, actor, {
        action: "library.client_share_stopped",
        targetType: "library_file",
        targetId: share.fileId,
        before: { clientAccountId: share.clientAccountId },
      });
      return true;
    });
  }

  /** The people of a client account who can sign in, to be told about new files. */
  async peopleOf(agencyId: string, clientAccountId: string): Promise<UserRow[]> {
    return withTenant(this.db, agencyId, (tx) =>
      tx
        .select()
        .from(users)
        .where(
          and(
            eq(users.clientAccountId, clientAccountId),
            eq(users.status, "active"),
            joinedSql(users),
          ),
        ),
    );
  }
}
