import { Module } from "@nestjs/common";
import { InquiriesModule } from "../inquiries/inquiries.module";
import { NewLeadsSource } from "../inquiries/leads/new-leads.source";
import { MessagesModule } from "../messages/messages.module";
import { NotificationsModule } from "../notifications/notifications.module";
import { UnreadNotificationsSource } from "../notifications/inbox/unread-notifications.source";
import { UnreadMessagesSource } from "../messages/chats/unread-messages.source";
import { SHELL_COUNT_SOURCES, type ShellCountSource } from "./shell-counts";
import { ShellController } from "./shell.controller";
import { ShellService } from "./shell.service";

@Module({
  imports: [MessagesModule, InquiriesModule, NotificationsModule],
  controllers: [ShellController],
  providers: [
    ShellService,
    // Each module with a menu badge adds its source here when it lands.
    {
      provide: SHELL_COUNT_SOURCES,
      inject: [UnreadMessagesSource, NewLeadsSource, UnreadNotificationsSource],
      useFactory: (...sources: ShellCountSource[]) => sources,
    },
  ],
})
export class ShellModule {}
