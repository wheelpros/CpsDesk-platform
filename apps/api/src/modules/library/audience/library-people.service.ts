import { BadRequestException, Injectable } from "@nestjs/common";
import type { LibraryAudienceOptions } from "@cpsdesk/contracts";
import type { UserRow } from "../../../core/auth/sessions.repository";
import { notFound } from "../../../core/http/not-found";
import { PermissionService } from "../../../core/permissions/permission.service";
import { LibraryViewerService, type StaffLibraryViewer } from "../library-viewer";
import { LibraryAudienceRepository } from "./library-audience.repository";

/** Who a file can be shared with: colleagues with Files access and clients in reach. */
@Injectable()
export class LibraryPeopleService {
  constructor(
    private readonly viewers: LibraryViewerService,
    private readonly audience: LibraryAudienceRepository,
    private readonly permissions: PermissionService,
  ) {}

  async options(agencyId: string, user: UserRow): Promise<LibraryAudienceOptions> {
    const viewer = await this.viewers.librarian(agencyId, user);
    const [people, clients] = await Promise.all([
      this.colleagues(agencyId, viewer),
      this.audience.clientsInReach(agencyId, viewer),
    ]);
    return {
      people: people.map(({ id, name, role }) => ({ id, name, role: role ?? "" })),
      clients,
    };
  }

  /** Chosen people must be active colleagues who can open Files. */
  async check(
    agencyId: string,
    viewer: StaffLibraryViewer,
    userIds: readonly string[],
  ): Promise<void> {
    if (!userIds.length) return;
    const allowed = new Set((await this.colleagues(agencyId, viewer)).map((person) => person.id));
    if (!userIds.every((id) => allowed.has(id))) {
      throw new BadRequestException("team: choose people who can open Files");
    }
  }

  /** Clients the viewer may newly share with. Anyone else's client is the same 404 as none. */
  async checkClients(
    agencyId: string,
    viewer: StaffLibraryViewer,
    clientIds: readonly string[],
  ): Promise<void> {
    if (!clientIds.length) return;
    const reach = new Set(
      (await this.audience.clientsInReach(agencyId, viewer)).map((client) => client.id),
    );
    if (!clientIds.every((id) => reach.has(id))) throw notFound();
  }

  private async colleagues(agencyId: string, viewer: StaffLibraryViewer): Promise<UserRow[]> {
    const staff = await this.audience.activeStaff(agencyId, viewer.id);
    const opens = await Promise.all(
      staff.map((person) => this.permissions.can(agencyId, person, "pages.files")),
    );
    return staff.filter((_, index) => opens[index]);
  }
}
