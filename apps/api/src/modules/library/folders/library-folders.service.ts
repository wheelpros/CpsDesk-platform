import { ConflictException, Injectable } from "@nestjs/common";
import { LIBRARY_FOLDER_LIMIT, type LibraryFolder, type LibraryFolders } from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../../core/http/not-found";
import { LibraryViewerService } from "../library-viewer";
import { LibraryFoldersRepository } from "./library-folders.repository";

/** A staff member's own folders. */
@Injectable()
export class LibraryFoldersService {
  constructor(
    private readonly viewers: LibraryViewerService,
    private readonly folders: LibraryFoldersRepository,
  ) {}

  async list(agencyId: string, user: UserRow): Promise<LibraryFolders> {
    const viewer = await this.viewers.librarian(agencyId, user);
    const rows = await this.folders.list(agencyId, viewer.id);
    return {
      items: rows.map((row) => ({ ...row, lastFileAt: row.lastFileAt?.toISOString() ?? null })),
    };
  }

  async create(
    agencyId: string,
    user: UserRow,
    name: string,
    actor: Actor,
  ): Promise<LibraryFolder> {
    const viewer = await this.viewers.librarian(agencyId, user);
    const id = await this.folders.create(agencyId, viewer.id, name, actor);
    if (!id) throw new ConflictException(`You can keep up to ${LIBRARY_FOLDER_LIMIT} folders`);
    return { id, name, files: 0, lastFileAt: null };
  }

  async rename(agencyId: string, user: UserRow, id: string, name: string, actor: Actor) {
    const viewer = await this.viewers.librarian(agencyId, user);
    const renamed = isUuid(id) && (await this.folders.rename(agencyId, viewer.id, id, name, actor));
    if (!renamed) throw notFound();
  }

  async remove(agencyId: string, user: UserRow, id: string, actor: Actor) {
    const viewer = await this.viewers.librarian(agencyId, user);
    const removed = isUuid(id) && (await this.folders.remove(agencyId, viewer.id, id, actor));
    if (!removed) throw notFound();
  }
}
