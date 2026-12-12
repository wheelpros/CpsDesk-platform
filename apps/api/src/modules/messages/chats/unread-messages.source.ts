import { ForbiddenException, Injectable } from "@nestjs/common";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import type { ShellCountSource } from "../../shell/shell-counts";
import { ChatsService } from "./chats.service";

/** The Messages badge: unread messages across the viewer's chats, muted ones left out. */
@Injectable()
export class UnreadMessagesSource implements ShellCountSource {
  readonly key = "messages";

  constructor(private readonly chats: ChatsService) {}

  async count(agencyId: string, user: UserRow): Promise<number | undefined> {
    try {
      const { items } = await this.chats.list(agencyId, user);
      return items
        .filter((chat) => chat.mutedUntil === null)
        .reduce((total, chat) => total + chat.unread, 0);
    } catch (error) {
      if (error instanceof ForbiddenException) return undefined;
      throw error;
    }
  }
}
