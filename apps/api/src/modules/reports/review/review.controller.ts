import { Body, Controller, HttpCode, HttpStatus, Param, Post, Put } from "@nestjs/common";
import {
  changeReviewersSchema,
  reviewReportSchema,
  type ActivityReport,
  type ChangeReviewers,
  type ReviewReport,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { ReviewService } from "./review.service";

@Controller("activity-reports/:id")
export class ReviewController {
  constructor(private readonly reviews: ReviewService) {}

  @Post("review")
  @HttpCode(HttpStatus.OK)
  review(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(reviewReportSchema)) input: ReviewReport,
    @CurrentActor() actor: Actor,
  ): Promise<ActivityReport> {
    return this.reviews.review(agency.id, session.user, id, input, actor);
  }

  @Put("reviewers")
  changeReviewers(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(changeReviewersSchema)) input: ChangeReviewers,
    @CurrentActor() actor: Actor,
  ): Promise<ActivityReport> {
    return this.reviews.changeReviewers(agency.id, session.user, id, input, actor);
  }

  @Post("reopen")
  @HttpCode(HttpStatus.OK)
  reopen(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @CurrentActor() actor: Actor,
  ): Promise<ActivityReport> {
    return this.reviews.reopen(agency.id, session.user, id, actor);
  }
}
