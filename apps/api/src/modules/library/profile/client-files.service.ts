import { Injectable } from "@nestjs/common";
import type { ClientFilePage } from "@cpsdesk/contracts";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { pageFrom } from "../../../core/http/paging";
import { ClientsService } from "../../clients/clients.service";
import { fileFields } from "../file-view";
import { LibraryViewerService } from "../library-viewer";
import { ClientFilesRepository } from "./client-files.repository";

/** The Files shared section of a client's profile. */
@Injectable()
export class ClientFilesService {
  constructor(
    private readonly clients: ClientsService,
    private readonly viewers: LibraryViewerService,
    private readonly files: ClientFilesRepository,
  ) {}

  async page(
    agencyId: string,
    user: UserRow,
    clientId: string,
    page: number,
  ): Promise<ClientFilePage> {
    const { account } = await this.clients.visible(agencyId, user, clientId);
    const viewer = await this.viewers.staff(agencyId, user);
    const { rows, total } = await this.files.page(agencyId, account.id, page);
    const items = rows.map(({ file, sharedAt, owner }) => ({
      ...fileFields(file),
      sharedAt: sharedAt.toISOString(),
      sharedBy: owner,
      canStopSharing: viewer.isDirector || owner.id === viewer.id,
    }));
    return pageFrom(items, total, page);
  }
}
