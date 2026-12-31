import { McpModule } from "./modules/mcp/mcp.module";
import { Module, type DynamicModule } from "@nestjs/common";
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from "@nestjs/core";
import { APP_CONFIG, type AppConfig } from "./config";
import { AuthGuard } from "./core/auth/auth.guard";
import { AuthModule } from "./core/auth/auth.module";
import type { IdentityProvider } from "./core/auth/google/google-identity";
import { PermissionGuard } from "./core/permissions/permission.guard";
import { PermissionsModule } from "./core/permissions/permissions.module";
import { RealtimeModule } from "./core/realtime/realtime.module";
import { OriginGuard } from "./core/http/origin.guard";
import { DatabaseModule } from "./core/database/database.module";
import { loggingModule } from "./core/logging/logging.module";
import { MailModule } from "./core/mail/mail.module";
import type { DelayedJobs } from "./core/jobs/delayed-jobs";
import { JobsModule } from "./core/jobs/jobs.module";
import { PushModule } from "./core/push/push.module";
import type { PushSender } from "./core/push/push-sender";
import type { Mailer } from "./core/mail/mailer";
import type { ObjectStore } from "./core/storage/object-store";
import { StorageModule } from "./core/storage/storage.module";
import { ApiErrorFilter } from "./core/http/error.filter";
import { TenantGuard } from "./core/tenancy/tenant.guard";
import { AgencyModule } from "./modules/agency/agency.module";
import { AuditModule } from "./modules/audit/audit.module";
import { ClientsModule } from "./modules/clients/clients.module";
import { DashboardModule } from "./modules/dashboard/dashboard.module";
import { ContentModule } from "./modules/content/content.module";
import { MessagesModule } from "./modules/messages/messages.module";
import { InquiriesModule } from "./modules/inquiries/inquiries.module";
import { LiveModule } from "./modules/live/live.module";
import { AnnouncementsModule } from "./modules/announcements/announcements.module";
import { NotificationsModule } from "./modules/notifications/notifications.module";
import { FormsModule } from "./modules/forms/forms.module";
import { ContractsModule } from "./modules/contracts/contracts.module";
import { LibraryModule } from "./modules/library/library.module";
import { MeetingsModule } from "./modules/meetings/meetings.module";
import { PhotosModule } from "./modules/photos/photos.module";
import { ProfileModule } from "./modules/profile/profile.module";
import { ProjectsModule } from "./modules/projects/projects.module";
import { ReportsModule } from "./modules/reports/reports.module";
import { SalesModule } from "./modules/sales/sales.module";
import { SettingsModule } from "./modules/settings/settings.module";
import { ShellModule } from "./modules/shell/shell.module";
import { SignUpModule } from "./modules/sign-up/sign-up.module";
import { HealthModule } from "./modules/health/health.module";
import { HelpCenterModule } from "./modules/help-center/help-center.module";
import { DemoCopiesModule } from "./modules/demo/copies/copies.module";
import { DemoModule } from "./modules/demo/demo.module";
import { DemoCopyGuard } from "./modules/demo/limits/demo-copy.guard";
import { DemoCountsInterceptor } from "./modules/demo/limits/demo-counts.interceptor";

/** Stand-ins for outside services: for tests, and for filling a demo in silence. */
export interface AppOptions {
  identityProvider?: IdentityProvider;
  mailer?: Mailer;
  objectStore?: ObjectStore;
  pushSender?: PushSender;
  delayedJobs?: DelayedJobs;
}

@Module({})
export class AppModule {
  static forConfig(config: AppConfig, options: AppOptions = {}): DynamicModule {
    return {
      module: AppModule,
      global: true,
      imports: [
        loggingModule(config),
        DatabaseModule,
        MailModule.register(options.mailer),
        PushModule.register(options.pushSender),
        StorageModule.register(options.objectStore),
        AuthModule.register(options.identityProvider),
        PermissionsModule,
        RealtimeModule,
        JobsModule.register(options.delayedJobs),
        AgencyModule,
        ClientsModule,
        PhotosModule,
        ProfileModule,
        ProjectsModule,
        ContentModule,
        MessagesModule,
        LiveModule,
        NotificationsModule,
        AnnouncementsModule,
        InquiriesModule,
        DashboardModule,
        MeetingsModule,
        ContractsModule,
        LibraryModule,
        FormsModule,
        AuditModule,
        SignUpModule,
        ShellModule,
        ReportsModule,
        SettingsModule,
        HelpCenterModule,
        SalesModule,
        HealthModule,
        DemoCopiesModule,
        DemoModule,
        ...(config.MCP_PILOT ? [McpModule.register(config.MCP_PUBLIC_INQUIRIES)] : []),
      ],
      providers: [
        { provide: APP_CONFIG, useValue: config },
        // Order matters: agency from host, then same-origin writes, then the session, then the
        // permission, then the limits of a visitor's demo.
        { provide: APP_GUARD, useClass: TenantGuard },
        { provide: APP_GUARD, useClass: OriginGuard },
        { provide: APP_GUARD, useClass: AuthGuard },
        { provide: APP_GUARD, useClass: PermissionGuard },
        { provide: APP_GUARD, useClass: DemoCopyGuard },
        { provide: APP_INTERCEPTOR, useClass: DemoCountsInterceptor },
        { provide: APP_FILTER, useClass: ApiErrorFilter },
      ],
      exports: [APP_CONFIG],
    };
  }
}
