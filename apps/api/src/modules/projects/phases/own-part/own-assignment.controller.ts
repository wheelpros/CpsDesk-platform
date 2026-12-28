import { Body, Controller, Param, Put } from "@nestjs/common";
import {
  myPhaseEstimateSchema,
  myPhaseNoteSchema,
  myPhasePartSchema,
  myPhaseStatusSchema,
  type MyPhaseEstimate,
  type MyPhaseNote,
  type MyPhasePart,
  type MyPhaseStatus,
  type Phase,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../../core/audit/current-actor";
import { CurrentSession } from "../../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../../core/http/zod.pipe";
import { CurrentAgency } from "../../../../core/tenancy/tenant.guard";
import { OwnAssignmentService } from "./own-assignment.service";

/** What a teammate changes about their own part of a phase. */
@Controller("projects/:projectId/phases/:phaseId")
export class OwnAssignmentController {
  constructor(private readonly own: OwnAssignmentService) {}

  @Put("my-part")
  savePart(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("projectId") projectId: string,
    @Param("phaseId") phaseId: string,
    @Body(new ZodPipe(myPhasePartSchema)) input: MyPhasePart,
    @CurrentActor() actor: Actor,
  ): Promise<Phase> {
    return this.own.savePart(agency.id, session.user, projectId, phaseId, input, actor);
  }

  @Put("my-status")
  setStatus(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("projectId") projectId: string,
    @Param("phaseId") phaseId: string,
    @Body(new ZodPipe(myPhaseStatusSchema)) input: MyPhaseStatus,
    @CurrentActor() actor: Actor,
  ): Promise<Phase> {
    return this.own.set(agency.id, session.user, projectId, phaseId, input, actor);
  }

  @Put("my-estimate")
  setEstimate(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("projectId") projectId: string,
    @Param("phaseId") phaseId: string,
    @Body(new ZodPipe(myPhaseEstimateSchema)) { estimateMinutes }: MyPhaseEstimate,
    @CurrentActor() actor: Actor,
  ): Promise<Phase> {
    return this.own.setEstimate(
      agency.id,
      session.user,
      projectId,
      phaseId,
      estimateMinutes,
      actor,
    );
  }

  @Put("my-note")
  setNote(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("projectId") projectId: string,
    @Param("phaseId") phaseId: string,
    @Body(new ZodPipe(myPhaseNoteSchema)) input: MyPhaseNote,
    @CurrentActor() actor: Actor,
  ): Promise<Phase> {
    return this.own.set(agency.id, session.user, projectId, phaseId, input, actor);
  }
}
