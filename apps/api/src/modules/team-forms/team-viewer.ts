import { ForbiddenException, Injectable } from "@nestjs/common";
import type { UserRow } from "../../core/auth/sessions/sessions.repository";
import { PermissionService } from "../../core/permissions/permission.service";
import type { StaffPrincipal } from "../mcp/access/principal";

export interface TeamViewer {
  id: string;
  director: boolean;
  readsAll: boolean;
  canSend: boolean;
}

@Injectable()
export class TeamViewers {
  constructor(private readonly permissions: PermissionService) {}
  async of(agencyId: string, user: UserRow): Promise<TeamViewer> {
    if (user.kind !== "staff") throw new ForbiddenException();
    const held = await this.permissions.held(agencyId, user);
    return {
      id: user.id,
      director: user.role === "director",
      readsAll: held.includes("team_forms.responses"),
      canSend: held.includes("team_forms.send"),
    };
  }
}

/** Through a connected app, no one reaches more than they held when they approved it. */
export function connectedViewer(
  principal: StaffPrincipal,
  area: "team_forms:read" | "team_forms:write" | "form_deletion:write",
): TeamViewer {
  const holds = principal.access.get(area);
  return {
    id: principal.userId,
    director: principal.directorFor?.(area) ?? false,
    readsAll: holds?.has("team_forms.responses") ?? false,
    canSend: holds?.has("team_forms.send") ?? false,
  };
}

export function rights(viewer: TeamViewer, senderId: string) {
  const canManage = viewer.id === senderId || viewer.director;
  return { canManage, canReadAll: canManage || viewer.readsAll };
}
