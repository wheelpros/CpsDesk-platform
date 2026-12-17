import { Injectable } from "@nestjs/common";
import {
  chatsOutput,
  contactsOutput,
  pageInput,
  threadInput,
  threadOutput,
} from "@cpsdesk/contracts";
import { pageOfItems } from "../../core/http/paging";
import { readTool } from "../mcp/registry/read-tool";
import type { StaffPrincipal } from "../mcp/access/principal";
import { ChatsService } from "./chats/chats.service";
import { ChatContactsService } from "./chats/chat-contacts.service";
import { ThreadService } from "./thread/thread.service";

const viewer = (p: StaffPrincipal) => ({
  id: p.userId,
  name: p.displayName,
  kind: "staff" as const,
  isDirector: p.directorFor?.("messages:read") ?? false,
});
@Injectable()
export class MessageReads {
  constructor(
    private readonly chats: ChatsService,
    private readonly contacts: ChatContactsService,
    private readonly thread: ThreadService,
  ) {}
  tools() {
    return [
      readTool(
        "list_messages",
        "List your staff conversations with unread counts.",
        pageInput,
        chatsOutput,
        (p, q) => this.list(p, q.page, "staff"),
      ),
      readTool(
        "read_chat",
        "Read staff chat by chat ID. Use before for older messages. Leaves unread marks unchanged.",
        threadInput,
        threadOutput,
        (p, q) => this.thread.history(p.agencyId, viewer(p), "staff", q.id, q.before),
      ),
      readTool(
        "list_message_people",
        "List colleagues you can message.",
        pageInput,
        contactsOutput,
        async (p, q) => {
          const people = await this.contacts.list(p.agencyId, viewer(p));
          return pageOfItems(
            people.filter((person) => person.userId !== null),
            q.page,
          );
        },
      ),
      readTool(
        "list_client_chats",
        "List your client conversations with unread counts.",
        pageInput,
        chatsOutput,
        (p, q) => this.list(p, q.page, "client"),
      ),
      readTool(
        "read_client_chat",
        "Read a client conversation by chat ID. Use before for older messages. Leaves unread marks unchanged.",
        threadInput,
        threadOutput,
        (p, q) => this.thread.history(p.agencyId, viewer(p), "client", q.id, q.before),
      ),
    ];
  }
  private async list(p: StaffPrincipal, page: number, kind: "staff" | "client") {
    const { items } = await this.chats.listForViewer(p.agencyId, viewer(p));
    return pageOfItems(
      items.filter((chat) => chat.kind === kind),
      page,
    );
  }
}
