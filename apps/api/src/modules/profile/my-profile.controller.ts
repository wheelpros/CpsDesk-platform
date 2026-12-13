import { Body, Controller, Get, Patch } from "@nestjs/common";
import { updateMyProfileSchema, type MyProfile, type UpdateMyProfile } from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../core/audit/current-actor";
import { CurrentSession } from "../../core/auth/auth.guard";
import type { ActiveSession } from "../../core/auth/sessions/session.service";
import { ZodPipe } from "../../core/http/zod.pipe";
import { CurrentAgency } from "../../core/tenancy/tenant.guard";
import { MyProfileService } from "./my-profile.service";

@Controller("me/profile")
export class MyProfileController {
  constructor(private readonly profiles: MyProfileService) {}

  @Get()
  get(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
  ): Promise<MyProfile> {
    return this.profiles.get(agency.id, session.user);
  }

  @Patch()
  update(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Body(new ZodPipe(updateMyProfileSchema)) input: UpdateMyProfile,
    @CurrentActor() actor: Actor,
  ): Promise<MyProfile> {
    return this.profiles.update(agency.id, session.user, input, actor);
  }
}
