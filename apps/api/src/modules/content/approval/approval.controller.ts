import { Body, Controller, Delete, Param, Post as HttpPost } from "@nestjs/common";
import {
  answerApprovalSchema,
  askApprovalSchema,
  type AnswerApproval,
  type AskApproval,
  type Post,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { ApprovalService } from "./approval.service";

@Controller("content/:id/approval")
export class ApprovalController {
  constructor(private readonly approvals: ApprovalService) {}

  /** Staff ask the post's client to approve it. */
  @HttpPost()
  ask(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(askApprovalSchema)) input: AskApproval,
    @CurrentActor() actor: Actor,
  ): Promise<Post> {
    return this.approvals.ask(agency.id, session.user, id, input, actor);
  }

  /** Staff take an unanswered ask back. */
  @Delete()
  withdraw(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @CurrentActor() actor: Actor,
  ): Promise<Post> {
    return this.approvals.withdraw(agency.id, session.user, id, actor);
  }

  /** The client approves or asks for changes. */
  @HttpPost("answer")
  answer(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(answerApprovalSchema)) input: AnswerApproval,
    @CurrentActor() actor: Actor,
  ): Promise<Post> {
    return this.approvals.answer(agency.id, session.user, id, input, actor);
  }
}
