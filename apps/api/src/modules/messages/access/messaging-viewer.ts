import { ForbiddenException, Injectable } from "@nestjs/common";
import { DIRECTOR_ROLE } from "@cpsdesk/permissions";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { PermissionService } from "../../../core/permissions/permission.service";
import type { ShellViewer } from "../../shell/shell-counts";
import { ClientMembersRepository } from "./client-members.repository";

/** Staff with pages.messages: chats with colleagues, and the clients they answer. */
export interface StaffMessagingViewer {
  kind: "staff";
  id: string;
  name: string;
  isDirector: boolean;
}

/** An active, joined member. Ownership does not grant access to other chats. */
export interface ClientMessagingViewer {
  kind: "client";
  id: string;
  name: string;
  clientAccountId: string;
  isOwner: boolean;
}

export type MessagingViewer = StaffMessagingViewer | ClientMessagingViewer;

/** Decides who may use Messages. */
@Injectable()
export class MessagingViewerService {
  constructor(
    private readonly permissions: PermissionService,
    private readonly members: ClientMembersRepository,
  ) {}

  async of(agencyId: string, user: UserRow): Promise<MessagingViewer> {
    return user.kind === "staff"
      ? this.staff(user, await this.permissions.can(agencyId, user, "pages.messages"))
      : this.client(agencyId, user);
  }

  async forShell({ agencyId, user, holds }: ShellViewer): Promise<MessagingViewer> {
    return user.kind === "staff"
      ? this.staff(user, holds.has("pages.messages"))
      : this.client(agencyId, user);
  }

  private staff(user: UserRow, allowed: boolean): StaffMessagingViewer {
    if (!allowed) {
      throw new ForbiddenException("You don't have permission to do that");
    }
    return { kind: "staff", id: user.id, name: user.name, isDirector: user.role === DIRECTOR_ROLE };
  }

  private async client(agencyId: string, user: UserRow): Promise<ClientMessagingViewer> {
    const accountId = user.clientAccountId;
    const member = accountId ? await this.members.activeMember(agencyId, accountId, user.id) : null;
    if (!accountId || !member) {
      throw new ForbiddenException("Join the company to use Messages");
    }
    return {
      kind: "client",
      id: user.id,
      name: user.name,
      clientAccountId: accountId,
      isOwner: member.isOwner,
    };
  }
}
