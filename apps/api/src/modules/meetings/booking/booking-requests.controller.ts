import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post } from "@nestjs/common";
import {
  createBookingRequestSchema,
  type BookingRequest,
  type CreateBookingRequest,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { BookingRequestsService } from "./booking-requests.service";

/** A booker's own "pick a time" links. */
@Controller("meetings/booking-requests")
export class BookingRequestsController {
  constructor(private readonly requests: BookingRequestsService) {}

  @Get()
  mine(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
  ): Promise<BookingRequest[]> {
    return this.requests.mine(agency, session.user);
  }

  @Post()
  send(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Body(new ZodPipe(createBookingRequestSchema)) input: CreateBookingRequest,
    @CurrentActor() actor: Actor,
  ): Promise<BookingRequest[]> {
    return this.requests.send(agency, session.user, input, actor);
  }

  @Post(":id/cancel")
  @HttpCode(HttpStatus.OK)
  cancel(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @CurrentActor() actor: Actor,
  ): Promise<BookingRequest[]> {
    return this.requests.cancel(agency, session.user, id, actor);
  }
}
