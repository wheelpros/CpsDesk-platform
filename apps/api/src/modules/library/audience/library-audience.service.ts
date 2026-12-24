import { ForbiddenException, Injectable } from "@nestjs/common";
import type { FileAudience, LibraryFile, ShareFiles, TeamAudience } from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../../core/http/not-found";
import { LibraryFilesRepository } from "../files/library-files.repository";
import { toLibraryFile } from "../files/library-file-view";
import { LibraryFilesService } from "../files/library-files.service";
import { LibraryViewerService } from "../library-viewer";
import { ShareNotifier } from "../notify/share-notifier";
import { LibraryAudienceRepository, type NewShare } from "./library-audience.repository";
import { LibraryPeopleService } from "./library-people.service";
import { LibraryFileWritesRepository } from "../files/library-file-writes.repository";

const idsOf = (rows: readonly { id: string }[]) => rows.map((row) => row.id);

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
    const { viewer, file, clients } = await this.prepareTeam(agency.id, user, id, input.team);
    const shared = new Set(clients.map((client) => client.id));
    const chosen = new Set(input.clientIds);
    const added = [...chosen].filter((clientId) => !shared.has(clientId));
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
    const { files, clients } = await this.prepareShare(agency.id, user, input);
    await this.shareAndTell(agency, idsOf(files), idsOf(clients), actor);
  }

  async stop(agency: AgencyRow, user: UserRow, share: NewShare, actor: Actor): Promise<void> {
    await this.prepareStop(agency.id, user, share);
    if (!(await this.audience.stop(agency.id, share, actor))) throw notFound();
  }

  /** The file, once the person may stop this client opening it. */
  async prepareStop(agencyId: string, user: UserRow, share: NewShare) {
    if (!isUuid(share.fileId) || !isUuid(share.clientAccountId)) throw notFound();
    const viewer = await this.viewers.staff(agencyId, user);
    const file = await this.files.findOpenable(agencyId, viewer, share.fileId);
    if (!file || !(await this.audience.isShared(agencyId, share))) throw notFound();
    if (file.ownerUserId !== viewer.id && !viewer.isDirector) {
      throw new ForbiddenException("Only whoever shared this file can stop sharing it");
    }
    return file;
  }

  /** The person's own file, once everyone newly chosen may see it. */
  async prepareTeam(agencyId: string, user: UserRow, id: string, team: TeamAudience) {
    const viewer = await this.viewers.librarian(agencyId, user);
    const record = await this.library.own(agencyId, viewer, id);
    const kept = record.people.filter((person) => team.userIds.includes(person.id));
    const newcomers = team.userIds.filter((userId) => !kept.some(({ id }) => id === userId));
    const joining = await this.people.check(agencyId, viewer, newcomers);
    return { ...record, viewer, chosen: [...kept, ...joining] };
  }

  /** The files and clients, once the person owns every one and reaches every other. */
  async prepareShare(agencyId: string, user: UserRow, input: ShareFiles) {
    const viewer = await this.viewers.librarian(agencyId, user);
    const fileIds = [...new Set(input.fileIds)];
    const files = await this.audience.ownedAmong(agencyId, viewer, fileIds);
    if (files.length !== fileIds.length) throw notFound();
    return { files, clients: await this.people.checkClients(agencyId, viewer, input.clientIds) };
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
