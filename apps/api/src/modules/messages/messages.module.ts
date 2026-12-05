import { Module } from "@nestjs/common";
import { ChatContactsService } from "./chats/chat-contacts.service";
import { ChatPartiesRepository } from "./access/chat-parties.repository";
import { ChatsController } from "./chats/chats.controller";
import { ChatsRepository } from "./chats/chats.repository";
import { ChatsService } from "./chats/chats.service";
import { MessagingViewerService } from "./access/messaging-viewer";

/** Private chats between staff, and between a client company and the people who answer it. */
@Module({
  controllers: [ChatsController],
  providers: [
    MessagingViewerService,
    ChatPartiesRepository,
    ChatsRepository,
    ChatsService,
    ChatContactsService,
  ],
})
export class MessagesModule {}
