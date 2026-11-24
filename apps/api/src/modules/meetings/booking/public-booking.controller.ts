import { Body, Controller, HttpCode, HttpStatus, Post } from "@nestjs/common";
import { RouteConfig } from "@nestjs/platform-fastify";
import {
  bookingLinkSchema,
  bookingOpenTimesSchema,
  pickBookingLinkTimeSchema,
  type BookingLink,
  type BookingOpenTimes,
  type OpenTimes,
  type PickBookingLinkTime,
  type PublicBooking,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import { Public } from "../../../core/auth/auth.guard";
import { SIGN_IN_RATE_LIMIT } from "../../../core/auth/sign-in-rate-limit";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { PublicBookingService } from "./public-booking.service";

/**
 * The emailed booking link. The token is the only key, sent in the body and
 * rate-limited like sign-in so links can't be guessed.
 */
@Controller("booking")
@Public()
export class PublicBookingController {
  constructor(private readonly booking: PublicBookingService) {}

  @Post("view")
  @RouteConfig(SIGN_IN_RATE_LIMIT)
  @HttpCode(HttpStatus.OK)
  view(
    @CurrentAgency() agency: AgencyRow,
    @Body(new ZodPipe(bookingLinkSchema)) input: BookingLink,
  ): Promise<PublicBooking> {
    return this.booking.view(agency, input.token);
  }

  @Post("open-times")
  @HttpCode(HttpStatus.OK)
  openTimes(
    @CurrentAgency() agency: AgencyRow,
    @Body(new ZodPipe(bookingOpenTimesSchema)) input: BookingOpenTimes,
  ): Promise<OpenTimes> {
    return this.booking.openTimesOf(agency, input);
  }

  @Post("pick")
  @RouteConfig(SIGN_IN_RATE_LIMIT)
  @HttpCode(HttpStatus.OK)
  pick(
    @CurrentAgency() agency: AgencyRow,
    @Body(new ZodPipe(pickBookingLinkTimeSchema)) input: PickBookingLinkTime,
    @CurrentActor() actor: Actor,
  ): Promise<PublicBooking> {
    return this.booking.pick(agency, input, actor);
  }
}
