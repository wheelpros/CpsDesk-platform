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
        kind === "staff"
          ? "Send text by chat id or colleague recipientId."
          : "Send text to memberId by chat id or company recipientId.",
        async ({ agency, user, principal, key }, input) => {
          const { id, recipientId, body } = input;
          const memberId = "memberId" in input ? input.memberId : null;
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
            requireChange(
              chat.kind === kind && chat.clientUserId === memberId && canWrite(parties, viewer),
            );
            const other = parties.staff.id === user.id ? parties.peer : parties.staff;
            return {
              state: [parties, chat.lastSeq],
              names: parties.client?.member
                ? {
                    [chat.id]: parties.client.name,
                    [parties.client.member.id]: parties.client.member.name,
                  }
                : { [chat.id]: other?.name ?? "" },
              apply: () => send(id),
            };
          }
          requireChange(recipientId);
          const contact: OpenChat = !memberId
            ? { kind: "person", userId: recipientId }
            : { kind: "client", clientId: recipientId, memberId };
          const target = await this.contacts.keyFor(agency.id, viewer, contact);
          requireChange(target);
          const member = memberId
            ? await this.contacts.clientRecipient(agency.id, recipientId, memberId)
            : null;
          if (memberId) requireChange(member);
          // Opening an empty chat is a write. Wait for confirmation before doing it.
          return {
            state: target,
            names: member ? { [member.id]: member.name, [recipientId]: member.company.name } : {},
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
              .map(({ user: { id, name, email } }) => ({ id, name, email }))
              .sort((a, b) => a.id.localeCompare(b.id)),
            apply: async () => (await this.announcements.send(agency, user, input, actor)).id,
          };
        },
      ),
    ];
  }
}
