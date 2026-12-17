import type { OpenChat } from "@cpsdesk/contracts";
import { ChatContactsService } from "./chats/chat-contacts.service";
import { Injectable } from "@nestjs/common";
import { change, requireChange } from "../mcp/changes/change";
import { AnnouncementsService } from "../announcements/announcements.service";
import { ChatsService } from "./chats/chats.service";
import { canWrite } from "./access/chat-rules";
import { MessageWritesService } from "./thread/message-writes.service";

@Injectable()
export class CommunicationsChanges {
  constructor(
    private readonly contacts: ChatContactsService,
    private readonly chats: ChatsService,
    private readonly messages: MessageWritesService,
    private readonly announcements: AnnouncementsService,
  ) {}
  tools() {
    const sends = (["staff", "client"] as const).map((kind) =>
      change(
        kind === "staff" ? "send_message" : "send_client_message",
        "Send text to a " +
          kind +
          " chat by id or to a " +
          (kind === "staff" ? "colleague" : "client company") +
          " by recipientId.",
        async ({ agency, user, principal, key }, { id, recipientId, body }) => {
          const viewer = {
            kind: "staff" as const,
            id: user.id,
            name: user.name,
            isDirector: user.role === "director" && !!principal.directorFor?.("chat_sending:write"),
          };
          const send = async (chatId: string) =>
            (
              await this.messages.send(agency.id, user, chatId, {
                body,
                link: null,
                replyToId: null,
                clientRef: key,
              })
            ).id;
          if (id) {
            const { chat, parties } = await this.chats.visible(agency.id, viewer, id);
            requireChange(chat.kind === kind && canWrite(parties, viewer));
            const other = parties.staff.id === user.id ? parties.peer : parties.staff;
            return {
              state: [parties, chat.lastSeq],
              names: { [chat.id]: (parties.client ?? other)?.name ?? "" },
              apply: () => send(id),
            };
          }
          requireChange(recipientId);
          const contact: OpenChat =
            kind === "staff"
              ? { kind: "person", userId: recipientId }
              : { kind: "client", clientId: recipientId };
          const target = await this.contacts.keyFor(agency.id, viewer, contact);
          requireChange(target);
          // Opening an empty chat is a write. Wait for confirmation before doing it.
          return {
            state: target,
            apply: async () => send((await this.chats.open(agency.id, user, contact)).id),
          };
        },
      ),
    );
    return [
      ...sends,
      change(
        "send_announcement",
        "Send a staff or client announcement. Recipient IDs are staff or company IDs.",
        async ({ agency, user, actor }, input) => {
          const to = await this.announcements.recipientsOf(agency.id, user, input);
          requireChange(to.length && (input.everyone || to.length === input.recipientIds.length));
          return {
            state: to
              .map(({ id, name, email }) => ({ id, name, email }))
              .sort((a, b) => a.id.localeCompare(b.id)),
            apply: async () => (await this.announcements.send(agency, user, input, actor)).id,
          };
        },
      ),
    ];
  }
}
