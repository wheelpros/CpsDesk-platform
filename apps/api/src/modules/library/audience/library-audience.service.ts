import { ForbiddenException, Injectable } from "@nestjs/common";
import type { FileAudience, LibraryFile, ShareFiles } from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../../core/http/not-found";
import { LibraryFilesRepository } from "../files/library-files.repository";
import { toLibraryFile } from "../files/library-file-view";
import { LibraryFilesService } from "../files/library-files.service";
import { LibraryViewerService } from "../library-viewer";
import { ShareNotifier } from "../notify/share-notifier";
import { LibraryAudienceRepository } from "./library-audience.repository";
import { LibraryPeopleService } from "./library-people.service";
import { LibraryFileWritesRepository } from "../files/library-file-writes.repository";

/** Changing who sees a file. Only its owner does, except that the Director may stop any client share. */
@Injectable()
export class LibraryAudienceService {
  constructor(
    private readonly viewers: LibraryViewerService,
    private readonly library: LibraryFilesService,
    private readonly files: LibraryFilesRepository,
    private readonly writes: LibraryFileWritesRepository,
    private readonly people: LibraryPeopleService,
    private readonly audience: LibraryAudienceRepository,
    private readonly notifier: ShareNotifier,
  ) {}

  /**
   * Makes the audience exactly this one. A client the owner can no longer
   * reach keeps its share: the owner can't see it to choose it again.
   */
  async set(
    agency: AgencyRow,
    user: UserRow,
    id: string,
    input: FileAudience,
    actor: Actor,
  ): Promise<LibraryFile> {
    const viewer = await this.viewers.librarian(agency.id, user);
    const { file, clients, people } = await this.library.own(agency.id, viewer, id);
    const shared = new Set(clients.map((client) => client.id));
    const chosen = new Set(input.clientIds);
    const added = [...chosen].filter((clientId) => !shared.has(clientId));
    const kept = new Set(people.map((person) => person.id));
    await this.people.check(
      agency.id,
      viewer,
      input.team.userIds.filter((userId) => !kept.has(userId)),
    );
    await this.people.checkClients(agency.id, viewer, added);

    await this.writes.setTeam(agency.id, file, input.team, actor);
    const reach = new Set(
      (await this.audience.clientsInReach(agency.id, viewer)).map((client) => client.id),
    );
    for (const clientAccountId of shared) {
      if (!chosen.has(clientAccountId) && reach.has(clientAccountId)) {
        await this.audience.stop(agency.id, { fileId: id, clientAccountId }, actor);
      }
    }
    await this.shareAndTell(agency, [id], added, actor);
    return toLibraryFile(await this.library.own(agency.id, viewer, id), viewer);
  }

  /** Several files at once, with one email per client person for all of them. */
  async share(agency: AgencyRow, user: UserRow, input: ShareFiles, actor: Actor): Promise<void> {
    const viewer = await this.viewers.librarian(agency.id, user);
    const fileIds = [...new Set(input.fileIds)];
    const owned = await this.audience.ownedAmong(agency.id, viewer, fileIds);
    if (owned.length !== fileIds.length) throw notFound();
    await this.people.checkClients(agency.id, viewer, input.clientIds);
    await this.shareAndTell(agency, fileIds, [...new Set(input.clientIds)], actor);
  }

  async stop(
    agency: AgencyRow,
    user: UserRow,
    share: { fileId: string; clientAccountId: string },
    actor: Actor,
  ): Promise<void> {
    if (!isUuid(share.fileId) || !isUuid(share.clientAccountId)) throw notFound();
    const viewer = await this.viewers.staff(agency.id, user);
    const file = await this.files.findOpenable(agency.id, viewer, share.fileId);
    if (!file) throw notFound();
    if (file.ownerUserId !== viewer.id && !viewer.isDirector) {
      throw new ForbiddenException("Only whoever shared this file can stop sharing it");
    }
    if (!(await this.audience.stop(agency.id, share, actor))) throw notFound();
  }

  private async shareAndTell(
    agency: AgencyRow,
    fileIds: readonly string[],
    clientIds: readonly string[],
    actor: Actor,
  ) {
    const shares = clientIds.flatMap((clientAccountId) =>
      fileIds.map((fileId) => ({ fileId, clientAccountId })),
    );
    const added = await this.audience.share(agency.id, shares, actor);
    for (const clientAccountId of new Set(added.map((share) => share.clientAccountId))) {
      const count = added.filter((share) => share.clientAccountId === clientAccountId).length;
      await this.notifier.filesShared(agency, clientAccountId, count);
    }
  }
}
