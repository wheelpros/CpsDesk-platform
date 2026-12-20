import { Body, Controller, Get, Param, Put } from "@nestjs/common";
import {
  personPermissionChangesSchema,
  rolePermissionChangesSchema,
  type PersonPermissionChanges,
  type PersonPermissions,
  type RolePermissionChanges,
  type RolePermissions,
  type StaffOption,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { RequirePermission } from "../../../core/permissions/permission.guard";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { PermissionsSettingsService } from "./permissions-settings.service";

@Controller("settings/permissions")
@RequirePermission("permissions.manage")
export class PermissionsSettingsController {
  constructor(private readonly permissions: PermissionsSettingsService) {}

  @Get("roles")
  roles(@CurrentAgency() agency: AgencyRow): Promise<RolePermissions> {
    return this.permissions.roles(agency.id);
  }

  @Put("roles")
  saveRoles(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Body(new ZodPipe(rolePermissionChangesSchema)) input: RolePermissionChanges,
    @CurrentActor() actor: Actor,
  ): Promise<RolePermissions> {
    return this.permissions.saveRoles(agency.id, session.user.id, input, actor);
  }

  @Get("people")
  people(@CurrentAgency() agency: AgencyRow): Promise<StaffOption[]> {
    return this.permissions.people(agency.id);
  }

  @Get("people/:id")
  person(@CurrentAgency() agency: AgencyRow, @Param("id") id: string): Promise<PersonPermissions> {
    return this.permissions.person(agency.id, id);
  }

  @Put("people/:id")
  savePerson(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(personPermissionChangesSchema)) input: PersonPermissionChanges,
    @CurrentActor() actor: Actor,
  ): Promise<PersonPermissions> {
    return this.permissions.savePerson(agency.id, session.user.id, id, input, actor);
  }
}
