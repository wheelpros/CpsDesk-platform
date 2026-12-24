import { ForbiddenException, Injectable } from "@nestjs/common";
import type { UserRow } from "../../core/auth/sessions/sessions.repository";
import type { Permission } from "@cpsdesk/permissions";
import { PermissionService } from "../../core/permissions/permission.service";
import type { StaffPrincipal } from "../mcp/access/principal";

/**
 * A staff member with the Forms page. reviews (forms.review) sees every form
 * and decides on it; readsAllResponses (forms.responses) reads every answer;
 * seesAllClients (clients.view_all) may build for any client. The Director may
 * delete a form together with its answers.
 */
export interface StaffFormsViewer {
  id: string;
  reviews: boolean;
  readsAllResponses: boolean;
  seesAllClients: boolean;
  director: boolean;
}

/** A client person: they see what was released to their company. */
export interface ClientFormsViewer {
  id: string;
  name: string;
  clientAccountId: string;
}

/** Through a connected app: what the area holds, and Director reach only where it was approved. */
export function connectedViewer(
  { userId, directorFor }: StaffPrincipal,
  holds: ReadonlySet<Permission>,
  area: "forms:read" | "form_deletion:write",
): StaffFormsViewer {
  return {
    id: userId,
    reviews: holds.has("forms.review"),
    readsAllResponses: holds.has("forms.responses"),
    seesAllClients: holds.has("clients.view_all"),
    director: area === "form_deletion:write" && !!directorFor?.(area),
  };
}

/** Who is asking, decided once per request. */
@Injectable()
export class FormsViewerService {
  constructor(private readonly permissions: PermissionService) {}

  async staff(agencyId: string, user: UserRow): Promise<StaffFormsViewer> {
    const viewer = await this.staffIfAllowed(agencyId, user);
    if (!viewer) throw new ForbiddenException("You don't have permission to do that");
    return viewer;
  }

  /** Null for someone who can't open the Forms page. */
  async staffIfAllowed(agencyId: string, user: UserRow): Promise<StaffFormsViewer | null> {
    const holds = new Set(await this.permissions.held(agencyId, user));
    if (!holds.has("pages.forms")) return null;
    return {
      id: user.id,
      reviews: holds.has("forms.review"),
      readsAllResponses: holds.has("forms.responses"),
      seesAllClients: holds.has("clients.view_all"),
      director: user.role === "director",
    };
  }

  client(user: UserRow): ClientFormsViewer {
    if (user.kind !== "client" || !user.clientAccountId) {
      throw new ForbiddenException("You can't do that");
    }
    return { id: user.id, name: user.name, clientAccountId: user.clientAccountId };
  }
}
