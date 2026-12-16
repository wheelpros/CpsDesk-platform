import { ForbiddenException, Injectable } from "@nestjs/common";
import type { ShellCountSource, ShellViewer } from "../../shell/shell-counts";
import { MessagingViewerService } from "../access/messaging-viewer";
import { ChatsService } from "./chats.service";

/** The Messages badge: unread messages across the viewer's chats, muted ones left out. */
@Injectable()
export class UnreadMessagesSource implements ShellCountSource {
  readonly key = "messages";

  constructor(
    private readonly chats: ChatsService,
    private readonly viewers: MessagingViewerService,
  ) {}

  async count(shell: ShellViewer): Promise<number | undefined> {
    try {
      const viewer = await this.viewers.forShell(shell);
      const { items } = await this.chats.listForViewer(shell.agencyId, viewer);
      return items
        .filter((chat) => chat.mutedUntil === null)
        .reduce((total, chat) => total + chat.unread, 0);
    } catch (error) {
      if (error instanceof ForbiddenException) return undefined;
      throw error;
    }
  }
}
