import { ForbiddenException, Injectable } from "@nestjs/common";
import type { Permission } from "@cpsdesk/permissions";
import type { UserRow } from "../../core/auth/sessions/sessions.repository";
import { PermissionService } from "../../core/permissions/permission.service";

/** A staff member on the Content page, with the permissions they hold right now. */
export interface StaffViewer {
  kind: "staff";
  id: string;
  holds: ReadonlySet<Permission>;
}

/** Someone on a client account: they see their company's posts and public ones. */
export interface ClientViewer {
  kind: "client";
  id: string;
  clientAccountId: string;
}

export type ContentViewer = StaffViewer | ClientViewer;

/**
 * Who is asking, decided once per request. Staff and clients share the
 * content routes, so the page permission is checked here: staff need
 * pages.content, clients need nothing more than a session.
 */
@Injectable()
export class ContentViewerService {
  constructor(private readonly permissions: PermissionService) {}

  async of(agencyId: string, user: UserRow): Promise<ContentViewer> {
    if (user.kind === "client") {
      if (!user.clientAccountId) throw new ForbiddenException("You can't do that");
      return { kind: "client", id: user.id, clientAccountId: user.clientAccountId };
    }
    const holds = new Set(await this.permissions.held(agencyId, user));
    if (!holds.has("pages.content")) {
      throw new ForbiddenException("You don't have permission to do that");
    }
    return { kind: "staff", id: user.id, holds };
  }

  async staff(agencyId: string, user: UserRow): Promise<StaffViewer> {
    const viewer = await this.of(agencyId, user);
    if (viewer.kind !== "staff") throw new ForbiddenException("You can't do that");
    return viewer;
  }

  async client(agencyId: string, user: UserRow): Promise<ClientViewer> {
    const viewer = await this.of(agencyId, user);
    if (viewer.kind !== "client") throw new ForbiddenException("You can't do that");
    return viewer;
  }
}
