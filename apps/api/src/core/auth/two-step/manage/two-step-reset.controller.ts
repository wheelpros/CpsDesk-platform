import { Controller, ForbiddenException, HttpCode, HttpStatus, Param, Post } from "@nestjs/common";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { DIRECTOR_ROLE } from "@cpsdesk/permissions";
import { CurrentActor } from "../../../audit/current-actor";
import { notFound } from "../../../http/not-found";
import { CurrentAgency } from "../../../tenancy/tenant.guard";
import { CurrentSession } from "../../auth.guard";
import type { ActiveSession } from "../../sessions/session.service";
import { TwoStepResetService } from "./two-step-reset.service";

/** The Director letting back in someone who lost their phone and their recovery codes. */
@Controller("people/:id/two-step/reset")
export class TwoStepResetController {
  constructor(private readonly twoStep: TwoStepResetService) {}

  @Post()
  @HttpCode(HttpStatus.NO_CONTENT)
  async reset(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() { user }: ActiveSession,
    @Param("id") id: string,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    if (user.role !== DIRECTOR_ROLE) throw new ForbiddenException("Only the Director can do this");
    // Their own is changed from their Profile, with a code.
    if (id === user.id) throw notFound();
    await this.twoStep.reset(agency, id, actor);
  }
}
