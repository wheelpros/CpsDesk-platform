import { Injectable } from "@nestjs/common";
import { change, requireChange } from "../mcp/changes/change";
import { MessagingViewerService } from "./access/messaging-viewer";
import { counterpartFor } from "./chats/chat-summary";
import { ChatsService } from "./chats/chats.service";
import { MessageSettingsService } from "./digest/message-settings.service";
import { MuteService } from "./notify/mute/mute.service";
import { MessageWritesService } from "./thread/message-writes.service";

@Injectable()
export class ChatManagementChanges {
  constructor(
    private readonly viewers: MessagingViewerService,
    private readonly chats: ChatsService,
    private readonly messages: MessageWritesService,
    private readonly mutes: MuteService,
    private readonly settings: MessageSettingsService,
  ) {}

  tools() {
    return [this.edit(), this.delete(), this.mute(), this.setSettings()];
  }

  private edit() {
    return change(
      "edit_my_message",
      "Edit a message you sent, within the time the portal allows.",
      async ({ agency, user }, { chatId, id, body }) => {
        const ids = { chatId, messageId: id };
        const { message, counterpart } = await this.messages.changeable(agency.id, user, ids);
        return {
          state: message.body,
          names: { [chatId]: counterpart, [id]: message.body },
          apply: async () => (await this.messages.edit(agency.id, user, ids, { body })).id,
        };
      },
    );
  }

  private delete() {
    return change(
      "delete_my_message",
      "Delete a message you sent, within the time the portal allows. This can't be undone.",
      async ({ agency, user }, { chatId, id }) => {
        const ids = { chatId, messageId: id };
        const { message, counterpart } = await this.messages.changeable(agency.id, user, ids);
        return {
          state: message.body,
          names: { [chatId]: counterpart, [id]: message.body },
          apply: async () => (await this.messages.delete(agency.id, user, ids)).id,
        };
      },
    );
  }

  private mute() {
    return change(
      "mute_chat",
      "Mute one of your chats for yourself, or unmute it with off.",
      async ({ agency, user }, { id, duration }) => {
        const viewer = await this.viewers.of(agency.id, user);
        const { parties } = await this.chats.visible(agency.id, viewer, id);
        return {
          state: null,
          names: { [id]: counterpartFor(parties, viewer).name },
          apply: async () => (await this.mutes.mute(agency.id, user, id, { duration })).id,
        };
      },
    );
  }

  private setSettings() {
    return change(
      "set_message_settings",
      "Choose whether you are emailed about messages you haven't read.",
      async ({ agency, user }, input) => {
        const current = await this.settings.get(agency.id, user);
        requireChange(current.emailUnread !== input.emailUnread);
        return {
          state: current,
          apply: async () => {
            await this.settings.update(agency.id, user, input);
            return user.id;
          },
        };
      },
    );
  }
}
