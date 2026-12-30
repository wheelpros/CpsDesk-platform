import { ForbiddenException, Injectable } from "@nestjs/common";
import { DIRECTOR_ROLE } from "@cpsdesk/permissions";
import type { UserRow } from "../../core/auth/sessions/sessions.repository";
import { PermissionService } from "../../core/permissions/permission.service";

/**
 * A staff member looking at files. hasFiles (pages.files) opens the library
 * and what colleagues shared; opensClients (clients.details) reaches files
 * shared with the clients in their scope.
 */
export interface StaffLibraryViewer {
  kind: "staff";
  id: string;
  isDirector: boolean;
  hasFiles: boolean;
  opensClients: boolean;
  seesAllClients: boolean;
}

/** A client person: they see what was shared with their company. */
export interface ClientLibraryViewer {
  kind: "client";
  id: string;
  clientAccountId: string;
}

export type LibraryViewer = StaffLibraryViewer | ClientLibraryViewer;

/** Who is asking, decided once per request. */
@Injectable()
export class LibraryViewerService {
  constructor(private readonly permissions: PermissionService) {}

  async of(agencyId: string, user: UserRow): Promise<LibraryViewer> {
    return user.kind === "client" ? this.client(user) : this.staff(agencyId, user);
  }

  async staff(agencyId: string, user: UserRow): Promise<StaffLibraryViewer> {
    if (user.kind !== "staff") throw new ForbiddenException("You can't do that");
    const holds = new Set(await this.permissions.held(agencyId, user));
    return {
      kind: "staff",
      id: user.id,
      isDirector: user.role === DIRECTOR_ROLE,
      hasFiles: holds.has("pages.files"),
      opensClients: holds.has("clients.details"),
      seesAllClients: holds.has("clients.view_all"),
    };
  }

  /** Staff with the Documents page. */
  async librarian(agencyId: string, user: UserRow): Promise<StaffLibraryViewer> {
    const viewer = await this.staff(agencyId, user);
    if (!viewer.hasFiles) throw new ForbiddenException("You don't have permission to do that");
    return viewer;
  }

  client(user: UserRow): ClientLibraryViewer {
    if (user.kind !== "client" || !user.clientAccountId) {
      throw new ForbiddenException("You can't do that");
    }
    return { kind: "client", id: user.id, clientAccountId: user.clientAccountId };
  }
}
