import { Body, Controller, Get, HttpCode, HttpStatus, Post } from "@nestjs/common";
import { shareFilesSchema, type LibraryAudienceOptions, type ShareFiles } from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { LibraryAudienceService } from "./library-audience.service";
import { LibraryPeopleService } from "./library-people.service";

@Controller("library")
export class LibraryAudienceController {
  constructor(
    private readonly people: LibraryPeopleService,
    private readonly audience: LibraryAudienceService,
  ) {}

  @Get("audience-options")
  options(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
  ): Promise<LibraryAudienceOptions> {
    return this.people.options(agency.id, session.user);
  }

  @Post("shares")
  @HttpCode(HttpStatus.NO_CONTENT)
  share(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Body(new ZodPipe(shareFilesSchema)) input: ShareFiles,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    return this.audience.share(agency, session.user, input, actor);
  }
}
