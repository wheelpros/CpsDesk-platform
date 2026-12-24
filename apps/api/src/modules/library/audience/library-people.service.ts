import { BadRequestException, Injectable } from "@nestjs/common";
import type { LibraryAudienceOptions } from "@cpsdesk/contracts";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { notFound } from "../../../core/http/not-found";
import { PermissionService } from "../../../core/permissions/permission.service";
import type { NamedRow } from "../file-view";
import { LibraryViewerService, type StaffLibraryViewer } from "../library-viewer";
import { LibraryAudienceRepository } from "./library-audience.repository";

/** The rows for these IDs, or null when one of them isn't there. */
function chosenFrom(rows: readonly NamedRow[], ids: readonly string[]): NamedRow[] | null {
  const chosen = rows.filter((row) => ids.includes(row.id)).map(({ id, name }) => ({ id, name }));
  return chosen.length === new Set(ids).size ? chosen : null;
}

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
  ): Promise<NamedRow[]> {
    if (!userIds.length) return [];
    const chosen = chosenFrom(await this.colleagues(agencyId, viewer), userIds);
    if (!chosen) throw new BadRequestException("team: choose people who can open Files");
    return chosen;
  }

  /** Clients the viewer may newly share with. Anyone else's client is the same 404 as none. */
  async checkClients(
    agencyId: string,
    viewer: StaffLibraryViewer,
    clientIds: readonly string[],
  ): Promise<NamedRow[]> {
    if (!clientIds.length) return [];
    const chosen = chosenFrom(await this.audience.clientsInReach(agencyId, viewer), clientIds);
    if (!chosen) throw notFound();
    return chosen;
  }

  private async colleagues(agencyId: string, viewer: StaffLibraryViewer): Promise<UserRow[]> {
    const staff = await this.audience.activeStaff(agencyId, viewer.id);
    return this.permissions.holders(agencyId, staff, "pages.files");
  }
}
