import { pageToolProviders } from "./page-tools/providers";
import { ClientChanges } from "./client/client-changes";
import { ClientPersonService } from "./client/client-person";
import { AccountReads } from "./client/client-reads";
import { TeamFormsModule } from "../team-forms/team-forms.module";
import { TeamFormReads } from "../team-forms/team-forms.mcp";
import { TeamFormChanges } from "../team-forms/team-forms.changes";
import { BrandingChanges } from "../settings/branding/branding.changes";
import { PhotosModule } from "../photos/photos.module";
import { PhotoChanges } from "../photos/photos.changes";
import { ImageLinks } from "../../core/storage/image/image-links";
import { CommunicationsChanges } from "../messages/communications.changes";
import { AppointmentsChanges } from "../meetings/appointments.changes";
import { PublicationChanges } from "../content/publication.changes";
import { ProjectPhaseChanges } from "../projects/phases/project-phase.changes";
import { PhaseApprovalChanges } from "../projects/phases/approval/phase-approval.changes";
import { ReviewChanges } from "../reports/review.changes";
import { AccountChanges } from "../profile/account.changes";
import { ProfileModule } from "../profile/profile.module";
import { ConfirmationExpiry } from "./changes/confirmation-expiry";
import { NoteChanges } from "../clients/details/notes.changes";
import { PhaseChanges } from "../projects/phases/own-part/own-assignment.changes";
import { ContentChanges } from "../content/content.changes";
import { FormChanges } from "../forms/forms.changes";
import { InquiryChanges } from "../inquiries/inquiries.changes";
import { ReportChanges } from "../reports/reports.changes";
import { MessageChanges } from "../messages/messages.changes";
import { NotificationChanges } from "../notifications/inbox/notifications.changes";
import { ChangeTools } from "./changes/change-tools";
import { ConfirmationRepository } from "./changes/confirmation.repository";
import { RecordNamesRepository } from "./changes/record-names.repository";
import { ConfirmationService } from "./changes/confirmation.service";
import { ContentModule } from "../content/content.module";
import { FormsModule } from "../forms/forms.module";
import { ContractsModule } from "../contracts/contracts.module";
import { LibraryModule } from "../library/library.module";
import { HelpCenterModule } from "../help-center/help-center.module";
import { InquiriesModule } from "../inquiries/inquiries.module";
import { ReportsModule } from "../reports/reports.module";
import { MessagesModule } from "../messages/messages.module";
import { AuditModule } from "../audit/audit.module";
import { SettingsModule } from "../settings/settings.module";
import { ContentReads } from "../content/content.mcp";
import { FormReads } from "../forms/forms.mcp";
import { InquiryReads } from "../inquiries/inquiries.mcp";
import { ReportReads } from "../reports/reports.mcp";
import { MessageReads } from "../messages/messages.mcp";
import { TrackingReads } from "../audit/audit.mcp";
import { SettingsReads } from "../settings/settings.mcp";
import { NoteReads } from "../clients/directory/notes.mcp";
import { WeeklyReads } from "../projects/briefs/weekly.mcp";
import { PublicInquiriesController } from "./public-inquiries.controller";
import { PublicInquiryTools } from "../inquiries/public/public-inquiry.mcp";
import { InquirySubmissionService } from "../inquiries/public/inquiry-submission.service";
import { Module, type DynamicModule } from "@nestjs/common";
import { SummaryRead } from "../dashboard/my-work/summary.mcp";
import { ClientReads } from "../clients/directory/clients.mcp";
import { ProjectReads } from "../projects/briefs/projects.mcp";
import { MeetingReads } from "../meetings/schedule/meetings.mcp";
import { AppointmentReads } from "../meetings/schedule/appointments.mcp";
import { NotificationReads } from "../notifications/inbox/notifications.mcp";
import { AnnouncementReads } from "../announcements/announcements.mcp";
import { SentAnnouncementsChanges } from "../announcements/sent/sent-announcements.changes";
import { DashboardModule } from "../dashboard/dashboard.module";
import { ClientsModule } from "../clients/clients.module";
import { ProjectsModule } from "../projects/projects.module";
import { MeetingsModule } from "../meetings/meetings.module";
import { NotificationsModule } from "../notifications/notifications.module";
import { AnnouncementsModule } from "../announcements/announcements.module";
import { OAuthModule } from "../oauth/oauth.module";
import { ConnectedAppsModule } from "../connected-apps/connected-apps.module";
import { GrantsModule } from "../connected-apps/grants/grants.module";
import { McpController } from "./mcp.controller";
import { AuthorizationService } from "./access/authorization.service";
import { McpService } from "./mcp.service";
import { ToolRegistry } from "./registry/tool-registry";
import { ActivityController } from "./activity/activity.controller";
import { ActivityService } from "./activity/activity.service";
import { ActivityRepository } from "./activity/activity.repository";
import { CallBudget } from "./limits/call-budget";
import { CallService } from "./transport/call.service";

@Module({
  imports: [
    TeamFormsModule,
    PhotosModule,
    ProfileModule,
    ContentModule,
    FormsModule,
    InquiriesModule,
    ContractsModule,
    LibraryModule,
    ReportsModule,
    MessagesModule,
    HelpCenterModule,
    AuditModule,
    SettingsModule,
    DashboardModule,
    ClientsModule,
    ProjectsModule,
    MeetingsModule,
    NotificationsModule,
    AnnouncementsModule,
    OAuthModule,
    ConnectedAppsModule,
    GrantsModule,
  ],
  controllers: [McpController, ActivityController],
  providers: [
    ClientChanges,
    AccountReads,
    ClientPersonService,
    ImageLinks,
    TeamFormReads,
    TeamFormChanges,
    BrandingChanges,
    PhotoChanges,
    AuthorizationService,
    McpService,
    ToolRegistry,
    ChangeTools,
    ConfirmationRepository,
    RecordNamesRepository,
    ConfirmationService,
    ConfirmationExpiry,
    NoteChanges,
    PhaseChanges,
    ContentChanges,
    FormChanges,
    InquiryChanges,
    ReportChanges,
    MessageChanges,
    NotificationChanges,
    CommunicationsChanges,
    SentAnnouncementsChanges,
    AppointmentsChanges,
    PublicationChanges,
    ProjectPhaseChanges,
    PhaseApprovalChanges,
    ReviewChanges,
    AccountChanges,
    ...pageToolProviders,
    ContentReads,
    FormReads,
    InquiryReads,
    ReportReads,
    MessageReads,
    TrackingReads,
    SettingsReads,
    NoteReads,
    WeeklyReads,
    SummaryRead,
    ClientReads,
    ProjectReads,
    MeetingReads,
    AppointmentReads,
    NotificationReads,
    AnnouncementReads,
    ActivityRepository,
    ActivityService,
    CallBudget,
    CallService,
  ],
})
export class McpModule {
  static register(publicInquiries = false): DynamicModule {
    return {
      module: McpModule,
      controllers: publicInquiries ? [PublicInquiriesController] : [],
      providers: publicInquiries ? [PublicInquiryTools, InquirySubmissionService] : [],
    };
  }
}
