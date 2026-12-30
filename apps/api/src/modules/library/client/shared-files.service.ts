import { Injectable } from "@nestjs/common";
import type { SharedFilePage, SharedFilesQuery } from "@cpsdesk/contracts";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../../core/http/not-found";
import { pageFrom } from "../../../core/http/paging";
import { fileFields } from "../file-view";
import { LibraryFilesRepository } from "../files/library-files.repository";
import { LibraryViewerService } from "../library-viewer";
import { SharedFilesRepository } from "./shared-files.repository";

/** The files on a client's Documents page. */
@Injectable()
export class SharedFilesService {
  constructor(
    private readonly viewers: LibraryViewerService,
    private readonly shared: SharedFilesRepository,
    private readonly files: LibraryFilesRepository,
  ) {}

  async page(agencyId: string, user: UserRow, query: SharedFilesQuery): Promise<SharedFilePage> {
    const viewer = this.viewers.client(user);
    const { rows, total, kinds } = await this.shared.page(agencyId, viewer, query);
    const items = rows.map(({ file, sharedAt, isNew }) => ({
      ...fileFields(file),
      sharedAt: sharedAt.toISOString(),
      isNew,
    }));
    return { ...pageFrom(items, total, query.page), kinds };
  }

  async markSeen(agencyId: string, user: UserRow, id: string): Promise<void> {
    const viewer = this.viewers.client(user);
    const file = isUuid(id) ? await this.files.findOpenable(agencyId, viewer, id) : null;
    if (!file) throw notFound();
    await this.shared.markSeen(agencyId, viewer, file.id);
  }
}
