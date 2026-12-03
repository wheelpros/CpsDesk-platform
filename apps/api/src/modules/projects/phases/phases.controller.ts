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
  Put,
  Query,
} from "@nestjs/common";
import {
  confirmDeleteSchema,
  createPhaseSchema,
  myPhaseNoteSchema,
  myPhaseStatusSchema,
  phaseListQuerySchema,
  updatePhaseSchema,
  type ClientPhasePage,
  type CreatePhase,
  type CreatedPhase,
  type MyPhaseNote,
  type MyPhaseStatus,
  type Phase,
  type PhaseListQuery,
  type PhaseTeamOptions,
  type StaffPhasePage,
  type UpdatePhase,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { MyPhaseService } from "./my-phase.service";
import { PhasesService } from "./phases.service";

@Controller("projects/:projectId/phases")
export class PhasesController {
  constructor(
    private readonly phases: PhasesService,
    private readonly myPhase: MyPhaseService,
  ) {}

  @Get()
  page(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("projectId") projectId: string,
    @Query(new ZodPipe(phaseListQuerySchema)) query: PhaseListQuery,
  ): Promise<StaffPhasePage | ClientPhasePage> {
    return this.phases.page(agency.id, session.user, projectId, query);
  }

  /** Who may be put on a phase of this project. */
  @Get("team-options")
  teamOptions(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("projectId") projectId: string,
  ): Promise<PhaseTeamOptions> {
    return this.phases.teamOptions(agency.id, session.user, projectId);
  }

  @Post()
  create(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("projectId") projectId: string,
    @Body(new ZodPipe(createPhaseSchema)) input: CreatePhase,
    @CurrentActor() actor: Actor,
  ): Promise<CreatedPhase> {
    return this.phases.create(agency.id, session.user, projectId, input, actor);
  }

  @Get(":phaseId")
  get(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("projectId") projectId: string,
    @Param("phaseId") phaseId: string,
  ): Promise<Phase> {
    return this.phases.get(agency.id, session.user, projectId, phaseId);
  }

  @Patch(":phaseId")
  update(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("projectId") projectId: string,
    @Param("phaseId") phaseId: string,
    @Body(new ZodPipe(updatePhaseSchema)) input: UpdatePhase,
    @CurrentActor() actor: Actor,
  ): Promise<Phase> {
    return this.phases.update(agency.id, session.user, projectId, phaseId, input, actor);
  }

  @Delete(":phaseId")
  @HttpCode(HttpStatus.NO_CONTENT)
  async delete(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("projectId") projectId: string,
    @Param("phaseId") phaseId: string,
    @Body(new ZodPipe(confirmDeleteSchema)) _confirm: unknown,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    await this.phases.delete(agency.id, session.user, projectId, phaseId, actor);
  }

  /** The signed-in person's own progress on the phase. */
  @Put(":phaseId/my-status")
  setMyStatus(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("projectId") projectId: string,
    @Param("phaseId") phaseId: string,
    @Body(new ZodPipe(myPhaseStatusSchema)) input: MyPhaseStatus,
    @CurrentActor() actor: Actor,
  ): Promise<Phase> {
    return this.myPhase.setStatus(agency.id, session.user, projectId, phaseId, input, actor);
  }

  /** The signed-in person's own note on what they do on the phase. */
  @Put(":phaseId/my-note")
  setMyNote(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("projectId") projectId: string,
    @Param("phaseId") phaseId: string,
    @Body(new ZodPipe(myPhaseNoteSchema)) input: MyPhaseNote,
    @CurrentActor() actor: Actor,
  ): Promise<Phase> {
    return this.myPhase.setNote(agency.id, session.user, projectId, phaseId, input, actor);
  }
}
