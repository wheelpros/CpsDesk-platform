import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
} from "@nestjs/common";
import {
  answerMeetingSchema,
  cancelMeetingSchema,
  createMeetingSchema,
  editMeetingSchema,
  meetingsQuerySchema,
  setMeetingTimeSchema,
  type AnswerMeeting,
  type CancelMeeting,
  type CreatedMeeting,
  type CreateMeeting,
  type EditMeeting,
  type Meeting,
  type MeetingList,
  type MeetingsQuery,
  type SetMeetingTime,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { MeetingTimeService } from "./meeting-time.service";
import { MeetingsService } from "./meetings.service";

/** The staff Appointments page. calendar.use is checked in the service, with the viewer. */
@Controller("meetings")
export class MeetingsController {
  constructor(
    private readonly meetings: MeetingsService,
    private readonly times: MeetingTimeService,
  ) {}

  @Get()
  between(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Query(new ZodPipe(meetingsQuerySchema)) query: MeetingsQuery,
  ): Promise<MeetingList> {
    return this.meetings.between(agency.id, session.user, query);
  }

  @Get("upcoming")
  upcoming(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
  ): Promise<MeetingList> {
    return this.meetings.upcoming(agency.id, session.user);
  }

  @Get("cancelled")
  calledOff(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
  ): Promise<Meeting[]> {
    return this.meetings.calledOff(agency.id, session.user);
  }

  @Get(":id")
  read(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
  ): Promise<Meeting> {
    return this.meetings.read(agency.id, session.user, id);
  }

  @Post()
  create(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Body(new ZodPipe(createMeetingSchema)) input: CreateMeeting,
    @CurrentActor() actor: Actor,
  ): Promise<CreatedMeeting> {
    return this.meetings.create(agency, session.user, input, actor);
  }

  @Put(":id")
  edit(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(editMeetingSchema)) input: EditMeeting,
    @CurrentActor() actor: Actor,
  ): Promise<Meeting> {
    return this.meetings.edit(agency, session.user, id, input, actor);
  }

  @Post(":id/answer")
  @HttpCode(HttpStatus.OK)
  answer(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(answerMeetingSchema)) input: AnswerMeeting,
    @CurrentActor() actor: Actor,
  ): Promise<Meeting> {
    return this.meetings.answer(agency, session.user, id, input, actor);
  }

  @Post(":id/time")
  @HttpCode(HttpStatus.OK)
  setTime(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(setMeetingTimeSchema)) input: SetMeetingTime,
    @CurrentActor() actor: Actor,
  ): Promise<Meeting> {
    return this.times.set(agency, session.user, id, input, actor);
  }

  @Post(":id/cancel")
  @HttpCode(HttpStatus.OK)
  cancel(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(cancelMeetingSchema)) input: CancelMeeting,
    @CurrentActor() actor: Actor,
  ): Promise<Meeting> {
    return this.meetings.cancel(agency, session.user, id, input, actor);
  }
}
