import { StaffChanges } from "./staff/staff.changes";
import { PermissionChanges } from "./permissions/permissions.changes";
import { Module } from "@nestjs/common";
import { InvitationMailer } from "../../core/auth/account-tokens/invitation/invitation.mailer";
import { AgencyModule } from "../agency/agency.module";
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
import { StaffListRepository } from "./staff/staff-list.repository";
import { StaffService } from "./staff/staff.service";
import { StaffWritesRepository } from "./staff/staff-writes.repository";
import { TimeZoneController } from "./time-zone/time-zone.controller";
import { TimeZoneRepository } from "./time-zone/time-zone.repository";
import { TimeZoneService } from "./time-zone/time-zone.service";

/** The Director's settings: the company, its look, its staff and what they may do. */
@Module({
  imports: [AgencyModule],
  controllers: [
    TimeZoneController,
    CompanyController,
    BrandingController,
    SlidesController,
    PublicSlidesController,
    StaffController,
    PermissionsSettingsController,
    DepartmentsController,
  ],
  exports: [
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
    StaffListRepository,
    StaffChoices,
    StaffWritesRepository,
    StaffMembersRepository,
    InvitationMailer,
    PermissionsSettingsService,
    PermissionChoicesRepository,
    DepartmentsService,
    DepartmentsRepository,
  ],
})
export class SettingsModule {}
