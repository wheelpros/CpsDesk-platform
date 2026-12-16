import { ForbiddenException, Injectable } from "@nestjs/common";
import { DIRECTOR_ROLE } from "@cpsdesk/permissions";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { PermissionService } from "../../../core/permissions/permission.service";
import type { ShellViewer } from "../../shell/shell-counts";
import { ChatPartiesRepository } from "./chat-parties.repository";

/** Staff with pages.messages: chats with colleagues, and the clients they answer. */
export interface StaffMessagingViewer {
  kind: "staff";
  id: string;
  name: string;
  isDirector: boolean;
}

/** A client company's owner, who speaks for the company. */
export interface ClientMessagingViewer {
  kind: "client";
  id: string;
  name: string;
  clientAccountId: string;
}

export type MessagingViewer = StaffMessagingViewer | ClientMessagingViewer;

/** Decides who may use Messages at all; teammates of a client company may not. */
@Injectable()
export class MessagingViewerService {
  constructor(
    private readonly permissions: PermissionService,
    private readonly parties: ChatPartiesRepository,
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
    const ownerId = accountId ? await this.parties.ownerOf(agencyId, accountId) : null;
    if (!accountId || ownerId !== user.id) {
      throw new ForbiddenException("Only your company's owner can use Messages");
    }
    return { kind: "client", id: user.id, name: user.name, clientAccountId: accountId };
  }
}
