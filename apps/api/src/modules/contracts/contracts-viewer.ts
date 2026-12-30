import { ForbiddenException, Injectable } from "@nestjs/common";
import type { Permission } from "@cpsdesk/permissions";
import type { UserRow } from "../../core/auth/sessions/sessions.repository";
import { PermissionService } from "../../core/permissions/permission.service";

/**
 * A staff member with the Documents page. creates (contracts.create) writes,
 * sends and takes back contracts; seesAllClients (clients.view_all) lifts the
 * limit to the clients whose team they are on. The Director signs for a
 * colleague who was deactivated before they could.
 */
export interface StaffContractsViewer {
  kind: "staff";
  id: string;
  creates: boolean;
  seesAllClients: boolean;
  isDirector: boolean;
}

/** A client person: they see what was sent to their company, and sign it when they are asked. */
export interface ClientContractsViewer {
  kind: "client";
  id: string;
  clientAccountId: string;
}

export type ContractsViewer = StaffContractsViewer | ClientContractsViewer;

/** Nobody without the Documents page. */
export function staffViewerOf(
  user: UserRow,
  holds: ReadonlySet<Permission>,
): StaffContractsViewer | undefined {
  if (!holds.has("pages.files")) return undefined;
  return {
    kind: "staff",
    id: user.id,
    creates: holds.has("contracts.create"),
    seesAllClients: holds.has("clients.view_all"),
    isDirector: user.role === "director",
  };
}

/** Who is asking, decided once per request. */
@Injectable()
export class ContractsViewerService {
  constructor(private readonly permissions: PermissionService) {}

  async of(agencyId: string, user: UserRow): Promise<ContractsViewer> {
    return user.kind === "client" ? this.client(user) : this.staff(agencyId, user);
  }

  async staff(agencyId: string, user: UserRow): Promise<StaffContractsViewer> {
    const viewer = staffViewerOf(user, new Set(await this.permissions.held(agencyId, user)));
    if (!viewer) throw notPermitted();
    return viewer;
  }

  /** Staff who may write contracts. */
  async creator(agencyId: string, user: UserRow): Promise<StaffContractsViewer> {
    const viewer = await this.staff(agencyId, user);
    if (!viewer.creates) throw notPermitted();
    return viewer;
  }

  client(user: UserRow): ClientContractsViewer {
    if (user.kind !== "client" || !user.clientAccountId) {
      throw new ForbiddenException("You can't do that");
    }
    return { kind: "client", id: user.id, clientAccountId: user.clientAccountId };
  }
}

const notPermitted = () => new ForbiddenException("You don't have permission to do that");
