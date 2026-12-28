import { Body, Controller, Param, Put } from "@nestjs/common";
import {
  myPostEstimateSchema,
  myPostNoteSchema,
  myPostPartSchema,
  myPostStatusSchema,
  type MyPostEstimate,
  type MyPostNote,
  type MyPostPart,
  type MyPostStatus,
  type Post,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../../core/audit/current-actor";
import { CurrentSession } from "../../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../../core/http/zod.pipe";
import { CurrentAgency } from "../../../../core/tenancy/tenant.guard";
import { OwnPartService } from "./own-part.service";

/** What a teammate changes about their own part of a post. */
@Controller("content/:id")
export class OwnPartController {
  constructor(private readonly ownPart: OwnPartService) {}

  @Put("my-part")
  savePart(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(myPostPartSchema)) input: MyPostPart,
    @CurrentActor() actor: Actor,
  ): Promise<Post> {
    return this.ownPart.savePart(agency.id, session.user, id, input, actor);
  }

  @Put("my-status")
  setStatus(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(myPostStatusSchema)) input: MyPostStatus,
    @CurrentActor() actor: Actor,
  ): Promise<Post> {
    return this.ownPart.set(agency.id, session.user, id, input, actor);
  }

  @Put("my-estimate")
  setEstimate(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(myPostEstimateSchema)) input: MyPostEstimate,
    @CurrentActor() actor: Actor,
  ): Promise<Post> {
    return this.ownPart.setEstimate(agency.id, session.user, id, input.estimateMinutes, actor);
  }

  @Put("my-note")
  setNote(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(myPostNoteSchema)) input: MyPostNote,
    @CurrentActor() actor: Actor,
  ): Promise<Post> {
    return this.ownPart.set(agency.id, session.user, id, input, actor);
  }
}
