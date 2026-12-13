import { Body, Controller, HttpCode, HttpStatus, Param, Post } from "@nestjs/common";
import {
  formVersionSchema,
  returnFormSchema,
  type FormVersion,
  type ReturnForm,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { RequirePermission } from "../../../core/permissions/permission.guard";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { FormReviewService } from "./form-review.service";

@Controller("forms/:id")
@RequirePermission("pages.forms")
export class FormReviewController {
  constructor(private readonly review: FormReviewService) {}

  @Post("approve")
  @HttpCode(HttpStatus.NO_CONTENT)
  approve(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(formVersionSchema)) { version }: FormVersion,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    return this.review.approve(agency, session.user, id, version, actor);
  }

  @Post("return")
  @HttpCode(HttpStatus.NO_CONTENT)
  sendBack(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(returnFormSchema)) input: ReturnForm,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    return this.review.sendBack(agency, session.user, id, input, actor);
  }
}
