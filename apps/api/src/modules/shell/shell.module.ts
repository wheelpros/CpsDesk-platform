import { TeamFormsModule } from "../team-forms/team-forms.module";
import { WaitingFormsSource } from "../team-forms/notify/waiting-forms.source";
import { Module } from "@nestjs/common";
import { ContractsModule } from "../contracts/contracts.module";
import { ContractsToSignSource } from "../contracts/contracts-to-sign.source";
import { InquiriesModule } from "../inquiries/inquiries.module";
import { NewLeadsSource } from "../inquiries/leads/new-leads.source";
import { MessagesModule } from "../messages/messages.module";
import { NotificationsModule } from "../notifications/notifications.module";
import { UnreadNotificationsSource } from "../notifications/inbox/unread-notifications.source";
import { UnreadMessagesSource } from "../messages/chats/unread-messages.source";
import { WaitingReportsSource } from "../reports/access/waiting-reports.source";
import { ReportsModule } from "../reports/reports.module";
import { SHELL_COUNT_SOURCES, type ShellCountSource } from "./shell-counts";
import { NewDemoRequestsSource } from "../sales/requests/new-requests.source";
import { SalesModule } from "../sales/sales.module";
import { ShellController } from "./shell.controller";
import { ShellService } from "./shell.service";

@Module({
  imports: [
    TeamFormsModule,
    MessagesModule,
    InquiriesModule,
    NotificationsModule,
    ReportsModule,
    ContractsModule,
    SalesModule,
  ],
  controllers: [ShellController],
  providers: [
    ShellService,
    // Each module with a menu badge adds its source here when it lands.
    {
      provide: SHELL_COUNT_SOURCES,
      inject: [
        UnreadMessagesSource,
        NewLeadsSource,
        UnreadNotificationsSource,
        WaitingReportsSource,
        WaitingFormsSource,
        ContractsToSignSource,
        NewDemoRequestsSource,
      ],
      useFactory: (...sources: ShellCountSource[]) => sources,
    },
  ],
})
export class ShellModule {}
