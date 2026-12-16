import { Injectable } from "@nestjs/common";
import type { ChatContact, ChatList, ChatSummary, OpenChat } from "@cpsdesk/contracts";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../../core/http/not-found";
import { MessagingViewerService, type MessagingViewer } from "../access/messaging-viewer";
import { ChatContactsService } from "./chat-contacts.service";
import { canSee } from "../access/chat-rules";
import { summaryOf } from "./chat-summary";
import { ChatsRepository, type ChatRecord } from "./chats.repository";

@Injectable()
export class ChatsService {
  constructor(
    private readonly viewers: MessagingViewerService,
    private readonly chats: ChatsRepository,
    private readonly contacts: ChatContactsService,
  ) {}

  /** The viewer's chats that have messages, newest first. */
  async list(agencyId: string, user: UserRow): Promise<ChatList> {
    const viewer = await this.viewers.of(agencyId, user);
    return this.listForViewer(agencyId, viewer);
  }

  async listForViewer(agencyId: string, viewer: MessagingViewer): Promise<ChatList> {
    const listed = await this.listed(agencyId, viewer);
    return { items: listed.map((record) => summaryOf(record, viewer)) };
  }

  /** The chats on the viewer's list: ones they may see that have messages. */
  async listed(agencyId: string, viewer: MessagingViewer): Promise<ChatRecord[]> {
    const records = await this.chats.involving(agencyId, viewer);
    return records.filter((r) => r.chat.lastSeq > 0 && canSee(r.parties, viewer));
  }

  async contactList(agencyId: string, user: UserRow): Promise<{ items: ChatContact[] }> {
    const viewer = await this.viewers.of(agencyId, user);
    return { items: await this.contacts.list(agencyId, viewer) };
  }

  /** The chat with this contact, made on first use. */
  async open(agencyId: string, user: UserRow, input: OpenChat): Promise<ChatSummary> {
    const viewer = await this.viewers.of(agencyId, user);
    const key = await this.contacts.keyFor(agencyId, viewer, input);
    if (!key) throw notFound();
    return summaryOf(await this.chats.findOrCreate(agencyId, viewer.id, key), viewer);
  }

  /** A chat the viewer may see; anything else is the same 404. */
  async visible(agencyId: string, viewer: MessagingViewer, chatId: string): Promise<ChatRecord> {
    const record = isUuid(chatId) ? await this.chats.find(agencyId, viewer.id, chatId) : null;
    if (!record || !canSee(record.parties, viewer)) throw notFound();
    return record;
  }
}
