import { StaffChanges } from "./staff/staff.changes";
import { PermissionChanges } from "./permissions/permissions.changes";
import { Module } from "@nestjs/common";
import { AgencyModule } from "../agency/agency.module";
import { ClientsModule } from "../clients/clients.module";
import { MeetingsModule } from "../meetings/meetings.module";
import { ProjectsModule } from "../projects/projects.module";
import { ReportsModule } from "../reports/reports.module";
import { StaffMembersRepository } from "./access/staff-members.repository";
import { BrandingController } from "./branding/branding.controller";
import { BrandingRepository } from "./branding/branding.repository";
import { BrandingService } from "./branding/branding.service";
import { CompanyController } from "./company/company.controller";
import { CompanyRepository } from "./company/company.repository";
import { CompanyService } from "./company/company.service";
import { DepartmentsController } from "./departments/departments.controller";
import { DepartmentsRepository } from "./departments/departments.repository";
import { DepartmentsService } from "./departments/departments.service";
import { PermissionChoicesRepository } from "./permissions/permission-choices.repository";
import { PermissionsSettingsController } from "./permissions/permissions-settings.controller";
import { PermissionsSettingsService } from "./permissions/permissions-settings.service";
import { PublicSlidesController } from "./slides/public-slides.controller";
import { SlidesController } from "./slides/slides.controller";
import { SlidesRepository } from "./slides/slides.repository";
import { SlidesService } from "./slides/slides.service";
import { StaffChoices } from "./staff/staff-choices";
import { StaffController } from "./staff/staff.controller";
import { StaffAccountsController } from "./staff/staff-accounts.controller";
import { StaffEmailRepository } from "./staff/email/staff-email.repository";
import { StaffEmail } from "./staff/email/staff-email.service";
import { StaffLeavingRepository } from "./staff/handover/staff-leaving.repository";
import { StaffLeaving } from "./staff/handover/staff-leaving.service";
import { StaffInvitationsRepository } from "./staff/invitations/staff-invitations.repository";
import { StaffInvitations } from "./staff/invitations/staff-invitations.service";
import { RoleChanges } from "./staff/role/role-changes.service";
import { StaffPeople } from "./staff/staff-people.service";
import { StaffListRepository } from "./staff/staff-list.repository";
import { StaffService } from "./staff/staff.service";
import { StaffWritesRepository } from "./staff/staff-writes.repository";
import { TimeZoneController } from "./time-zone/time-zone.controller";
import { TimeZoneRepository } from "./time-zone/time-zone.repository";
import { TimeZoneService } from "./time-zone/time-zone.service";

/** The Director's settings: the company, its look, its staff and what they may do. */
@Module({
  imports: [AgencyModule, ClientsModule, ProjectsModule, MeetingsModule, ReportsModule],
  controllers: [
    TimeZoneController,
    CompanyController,
    BrandingController,
    SlidesController,
    PublicSlidesController,
    StaffController,
    StaffAccountsController,
    PermissionsSettingsController,
    DepartmentsController,
  ],
  exports: [
    StaffService,
    StaffInvitations,
    StaffEmail,
    StaffLeaving,
    DepartmentsService,
    TimeZoneService,
    CompanyService,
    PermissionsSettingsService,
    BrandingService,
    SlidesService,
    StaffChanges,
    PermissionChanges,
  ],
  providers: [
    TimeZoneService,
    TimeZoneRepository,
    CompanyService,
    CompanyRepository,
    BrandingService,
    BrandingRepository,
    SlidesService,
    SlidesRepository,
    StaffChanges,
    PermissionChanges,
    StaffService,
    StaffPeople,
    StaffLeaving,
    StaffLeavingRepository,
    StaffInvitations,
    StaffInvitationsRepository,
    StaffEmail,
    StaffEmailRepository,
    RoleChanges,
    StaffListRepository,
    StaffChoices,
    StaffWritesRepository,
    StaffMembersRepository,
    PermissionsSettingsService,
    PermissionChoicesRepository,
    DepartmentsService,
    DepartmentsRepository,
  ],
})
export class SettingsModule {}
