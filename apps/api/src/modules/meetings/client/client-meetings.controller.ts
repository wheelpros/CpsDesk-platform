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
  editMeetingRequestSchema,
  meetingsQuerySchema,
  openTimesQuerySchema,
  requestMeetingSchema,
  type AnswerMeeting,
  type CancelMeeting,
  type CreatedMeeting,
  type EditMeetingRequest,
  type Meeting,
  type MeetingList,
  type MeetingsQuery,
  type OpenTimes,
  type OpenTimesQuery,
  type RequestMeeting,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { ClientMeetingsService } from "./client-meetings.service";

/** A client's meetings, on their Dashboard. Staff get 403 here. */
@Controller("my-meetings")
export class ClientMeetingsController {
  constructor(private readonly meetings: ClientMeetingsService) {}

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

  @Get("open-times")
  openTimes(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Query(new ZodPipe(openTimesQuerySchema)) query: OpenTimesQuery,
  ): Promise<OpenTimes> {
    return this.meetings.openTimesOf(agency, session.user, query);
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
  request(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Body(new ZodPipe(requestMeetingSchema)) input: RequestMeeting,
    @CurrentActor() actor: Actor,
  ): Promise<CreatedMeeting> {
    return this.meetings.request(agency, session.user, input, actor);
  }

  @Put(":id")
  edit(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(editMeetingRequestSchema)) input: EditMeetingRequest,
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

  @Post(":id/withdraw")
  @HttpCode(HttpStatus.OK)
  withdraw(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(cancelMeetingSchema)) input: CancelMeeting,
    @CurrentActor() actor: Actor,
  ): Promise<Meeting> {
    return this.meetings.withdraw(agency, session.user, id, input, actor);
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
