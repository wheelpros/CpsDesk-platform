import { MessageStaffService } from "./access/message-staff.service";
import { ClientMembersRepository } from "./access/client-members.repository";
import { Module } from "@nestjs/common";
import { ContentModule } from "../content/content.module";
import { FormsModule } from "../forms/forms.module";
import { ProjectsModule } from "../projects/projects.module";
import { LINK_TARGETS, type LinkTarget } from "./links/link-target";
import { LinksController } from "./links/links.controller";
import { MessageSearchRepository } from "./search/message-search.repository";
import { MessageSearchService } from "./search/message-search.service";
import { SearchController } from "./search/search.controller";
import { MessageSettingsController } from "./digest/message-settings.controller";
import { MessageSettingsRepository } from "./digest/message-settings.repository";
import { MessageSettingsService } from "./digest/message-settings.service";
import { UnreadDigestService } from "./digest/unread-digest.service";
import { ChatMutesRepository } from "./notify/mute/chat-mutes.repository";
import { NewMessageNotifier } from "./notify/new-message-notifier.service";
import { MuteController } from "./notify/mute/mute.controller";
import { MuteService } from "./notify/mute/mute.service";
import { NewMessagePushService } from "./notify/push/new-message-push.service";
import { MessageLinksService } from "./links/message-links.service";
import { FormLinkTarget } from "./links/targets/form-link.target";
import { PhaseLinkTarget } from "./links/targets/phase-link.target";
import { PhaseProjectsRepository } from "./links/targets/phase-projects.repository";
import { PostLinkTarget } from "./links/targets/post-link.target";
import { ProjectLinkTarget } from "./links/targets/project-link.target";
import { MessageRenderService } from "./thread/message-render.service";
import { ChatContactsService } from "./chats/chat-contacts.service";
import { ChatPartiesRepository } from "./access/chat-parties.repository";
import { ChatsController } from "./chats/chats.controller";
import { ChatsRepository } from "./chats/chats.repository";
import { ChatsService } from "./chats/chats.service";
import { MessagingViewerService } from "./access/messaging-viewer";
import { ChatAudienceService } from "./live/chat-audience.service";
import { LastSeenRepository } from "./live/last-seen.repository";
import { ClientChatController } from "./client-chat/client-chat.controller";
import { ClientChatService } from "./client-chat/client-chat.service";
import { LiveController } from "./live/live.controller";
import { ChatPresenceHook } from "./live/chat-presence.hook";
import { TypingService } from "./live/typing.service";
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
const LINK_TARGET_TYPES = [ProjectLinkTarget, PhaseLinkTarget, PostLinkTarget, FormLinkTarget];

@Module({
  imports: [ProjectsModule, ContentModule, FormsModule],
  controllers: [
    ChatsController,
    ThreadController,
    LiveController,
    LinksController,
    SearchController,
    MuteController,
    MessageSettingsController,
    ClientChatController,
  ],
  providers: [
    ChatMutesRepository,
    MuteService,
    NewMessagePushService,
    NewMessageNotifier,
    MessageSettingsRepository,
    MessageSettingsService,
    UnreadDigestService,
    MessageSearchRepository,
    MessageSearchService,
    MessagingViewerService,
    ChatPartiesRepository,
    ClientMembersRepository,
    MessageStaffService,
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
    TypingService,
    ChatPresenceHook,
    UnreadMessagesSource,
    ...LINK_TARGET_TYPES,
    PhaseProjectsRepository,
    {
      provide: LINK_TARGETS,
      inject: LINK_TARGET_TYPES,
      useFactory: (...targets: LinkTarget[]) => targets,
    },
    MessageLinksService,
    MessageRenderService,
    ClientChatService,
  ],
  exports: [
    MessageSearchService,
    MessageSettingsService,
    MuteService,
    MessagingViewerService,
    MessageWritesService,
    ChatsService,
    ChatContactsService,
    ThreadService,
    UnreadMessagesSource,
    ChatPresenceHook,
  ],
})
export class MessagesModule {}
