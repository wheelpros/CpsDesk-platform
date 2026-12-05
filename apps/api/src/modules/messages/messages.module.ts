import { Module } from "@nestjs/common";
import { ChatContactsService } from "./chats/chat-contacts.service";
import { ChatPartiesRepository } from "./access/chat-parties.repository";
import { ChatsController } from "./chats/chats.controller";
import { ChatsRepository } from "./chats/chats.repository";
import { ChatsService } from "./chats/chats.service";
import { MessagingViewerService } from "./access/messaging-viewer";
import { ChatAudienceService } from "./live/chat-audience.service";
import { LastSeenRepository } from "./live/last-seen.repository";
import { LiveStreamService } from "./live/live-stream.service";
import { LiveController } from "./live/live.controller";
import { MessageEventsService } from "./live/message-events.service";
import { PresenceService } from "./live/presence.service";
import { MessageWritesRepository } from "./thread/message-writes.repository";
import { MessageWritesService } from "./thread/message-writes.service";
import { ThreadContextService } from "./thread/thread-context.service";
import { ThreadController } from "./thread/thread.controller";
import { ThreadRepository } from "./thread/thread.repository";
import { ThreadService } from "./thread/thread.service";
import { UnreadMessagesSource } from "./chats/unread-messages.source";

/** Private chats between staff, and between a client company and the people who answer it. */
@Module({
  controllers: [ChatsController, ThreadController, LiveController],
  providers: [
    MessagingViewerService,
    ChatPartiesRepository,
    ChatsRepository,
    ChatsService,
    ChatContactsService,
    ThreadContextService,
    ThreadRepository,
    ThreadService,
    MessageWritesRepository,
    MessageWritesService,
    ChatAudienceService,
    MessageEventsService,
    LastSeenRepository,
    PresenceService,
    LiveStreamService,
    UnreadMessagesSource,
  ],
  exports: [UnreadMessagesSource],
})
export class MessagesModule {}
