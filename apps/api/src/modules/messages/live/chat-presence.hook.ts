import { ForbiddenException, Injectable } from "@nestjs/common";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import type { LiveStreamHook } from "../../live/live-stream-hooks";
import { MessagingViewerService, type MessagingViewer } from "../access/messaging-viewer";
import { PresenceService } from "./presence.service";

/** Shows a person online to their chats while a stream is open, and last seen after. */
@Injectable()
export class ChatPresenceHook implements LiveStreamHook {
  constructor(
    private readonly viewers: MessagingViewerService,
    private readonly presence: PresenceService,
  ) {}

  async online(agencyId: string, user: UserRow): Promise<void> {
    const viewer = await this.viewerOf(agencyId, user);
    if (viewer) await this.presence.cameOnline(agencyId, viewer);
  }

  async offline(agencyId: string, user: UserRow): Promise<void> {
    const viewer = await this.viewerOf(agencyId, user);
    if (viewer) await this.presence.wentOffline(agencyId, viewer);
  }

  /** Someone who can't use Messages has no chats to tell. */
  private async viewerOf(agencyId: string, user: UserRow): Promise<MessagingViewer | null> {
    try {
      return await this.viewers.of(agencyId, user);
    } catch (error) {
      if (error instanceof ForbiddenException) return null;
      throw error;
    }
  }
}
