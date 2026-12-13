import { Body, Controller, Get, Param, Post, Put } from "@nestjs/common";
import {
  departmentNameSchema,
  setDepartmentArchivedSchema,
  type Department,
  type DepartmentList,
  type DepartmentName,
  type SetDepartmentArchived,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { RequirePermission } from "../../../core/permissions/permission.guard";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { DepartmentsService } from "./departments.service";

@Controller("settings/departments")
@RequirePermission("settings.manage")
export class DepartmentsController {
  constructor(private readonly departments: DepartmentsService) {}

  @Get()
  list(@CurrentAgency() agency: AgencyRow): Promise<DepartmentList> {
    return this.departments.list(agency.id);
  }

  @Post()
  create(
    @CurrentAgency() agency: AgencyRow,
    @Body(new ZodPipe(departmentNameSchema)) input: DepartmentName,
    @CurrentActor() actor: Actor,
  ): Promise<Department> {
    return this.departments.create(agency.id, input.name, actor);
  }

  @Put(":id")
  rename(
    @CurrentAgency() agency: AgencyRow,
    @Param("id") id: string,
    @Body(new ZodPipe(departmentNameSchema)) input: DepartmentName,
    @CurrentActor() actor: Actor,
  ): Promise<Department> {
    return this.departments.rename(agency.id, id, input.name, actor);
  }

  @Put(":id/archived")
  setArchived(
    @CurrentAgency() agency: AgencyRow,
    @Param("id") id: string,
    @Body(new ZodPipe(setDepartmentArchivedSchema)) input: SetDepartmentArchived,
    @CurrentActor() actor: Actor,
  ): Promise<Department> {
    return this.departments.setArchived(agency.id, id, input.archived, actor);
  }
}
