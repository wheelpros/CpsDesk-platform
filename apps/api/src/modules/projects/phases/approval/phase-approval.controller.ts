import { Body, Controller, Delete, Param, Post } from "@nestjs/common";
import {
  answerApprovalSchema,
  askApprovalSchema,
  type AnswerApproval,
  type AskApproval,
  type Phase,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../../core/audit/current-actor";
import { CurrentSession } from "../../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../../core/http/zod.pipe";
import { CurrentAgency } from "../../../../core/tenancy/tenant.guard";
import { PhaseApprovalService } from "./phase-approval.service";

@Controller("projects/:projectId/phases/:phaseId/approval")
export class PhaseApprovalController {
  constructor(private readonly approvals: PhaseApprovalService) {}

  /** Staff ask the project's client to approve the phase. */
  @Post()
  ask(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("projectId") projectId: string,
    @Param("phaseId") phaseId: string,
    @Body(new ZodPipe(askApprovalSchema)) input: AskApproval,
    @CurrentActor() actor: Actor,
  ): Promise<Phase> {
    return this.approvals.ask(agency.id, session.user, projectId, phaseId, input, actor);
  }

  /** Staff take an unanswered ask back. */
  @Delete()
  withdraw(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("projectId") projectId: string,
    @Param("phaseId") phaseId: string,
    @CurrentActor() actor: Actor,
  ): Promise<Phase> {
    return this.approvals.withdraw(agency.id, session.user, projectId, phaseId, actor);
  }

  /** The client approves or asks for changes. */
  @Post("answer")
  answer(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("projectId") projectId: string,
    @Param("phaseId") phaseId: string,
    @Body(new ZodPipe(answerApprovalSchema)) input: AnswerApproval,
    @CurrentActor() actor: Actor,
  ): Promise<Phase> {
    return this.approvals.answer(agency.id, session.user, projectId, phaseId, input, actor);
  }
}
