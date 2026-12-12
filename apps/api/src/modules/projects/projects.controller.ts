import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from "@nestjs/common";
import {
  confirmDeleteSchema,
  createProjectSchema,
  projectListQuerySchema,
  updateProjectSchema,
  type ClientProjectPage,
  type CreateProject,
  type CreatedProject,
  type Project,
  type ProjectFormOptions,
  type ProjectListQuery,
  type StaffProjectPage,
  type UpdateProject,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../core/audit/current-actor";
import { CurrentSession } from "../../core/auth/auth.guard";
import type { ActiveSession } from "../../core/auth/sessions/session.service";
import { ZodPipe } from "../../core/http/zod.pipe";
import { CurrentAgency } from "../../core/tenancy/tenant.guard";
import { ProjectsService } from "./projects.service";

/** Staff and clients share these routes; the service answers each in their own shape. */
@Controller("projects")
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  @Get()
  page(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Query(new ZodPipe(projectListQuerySchema)) query: ProjectListQuery,
  ): Promise<StaffProjectPage | ClientProjectPage> {
    return this.projects.page(agency.id, session.user, query);
  }

  @Get("form-options")
  formOptions(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
  ): Promise<ProjectFormOptions> {
    return this.projects.formOptions(agency.id, session.user);
  }

  @Post()
  create(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Body(new ZodPipe(createProjectSchema)) input: CreateProject,
    @CurrentActor() actor: Actor,
  ): Promise<CreatedProject> {
    return this.projects.create(agency.id, session.user, input, actor);
  }

  @Get(":id")
  get(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
  ): Promise<Project> {
    return this.projects.get(agency.id, session.user, id);
  }

  @Patch(":id")
  update(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(updateProjectSchema)) input: UpdateProject,
    @CurrentActor() actor: Actor,
  ): Promise<Project> {
    return this.projects.update(agency.id, session.user, id, input, actor);
  }

  /** Permanent: the project, its phases and their files. */
  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  async delete(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(confirmDeleteSchema)) _confirm: unknown,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    await this.projects.delete(agency.id, session.user, id, actor);
  }
}
