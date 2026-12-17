import { ConflictException, Injectable } from "@nestjs/common";
import type {
  BookingOpenTimes,
  OpenTimes,
  PickBookingLinkTime,
  PublicBooking,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { hashToken } from "../../../core/auth/tokens";
import { notFound } from "../../../core/http/not-found";
import { agencyNameIn } from "../../../core/auth/account-tokens/agency-name";
import { todayIn } from "../../../core/time/today-in";
import { OpenTimesService } from "../availability/open-times.service";
import { notAnOpenTime } from "../rules/meeting-errors";
import { futureInstant } from "../rules/future-instant";
import { MeetingNotifier } from "../notify/meeting-notifier";
import { BookingRequestsRepository } from "./booking-requests.repository";

type Found = NonNullable<Awaited<ReturnType<BookingRequestsRepository["byToken"]>>>;

/**
 * The page behind an emailed booking link, open to anyone holding the link.
 * Picking a time books it straight in: it was one of the host's open times.
 */
@Injectable()
export class PublicBookingService {
  constructor(
    private readonly requests: BookingRequestsRepository,
    private readonly openTimes: OpenTimesService,
    private readonly notifier: MeetingNotifier,
  ) {}

  async view(agency: AgencyRow, token: string): Promise<PublicBooking> {
    return this.toPublic(agency, await this.found(agency, token));
  }

  async openTimesOf(agency: AgencyRow, input: BookingOpenTimes): Promise<OpenTimes> {
    const found = await this.found(agency, input.token);
    if (stateOf(found) !== "open") return { timeZone: input.zone, slots: [] };
    const from = input.from < found.request.windowFrom ? found.request.windowFrom : input.from;
    const to = input.to > found.request.windowTo ? found.request.windowTo : input.to;
    if (from > to) return { timeZone: input.zone, slots: [] };
    return this.openTimes.of(
      agency.id,
      [found.request.hostUserId],
      { from, to, duration: found.request.durationMinutes },
      input.zone,
    );
  }

  async pick(agency: AgencyRow, input: PickBookingLinkTime, actor: Actor): Promise<PublicBooking> {
    const found = await this.found(agency, input.token);
    if (stateOf(found) !== "open") throw new ConflictException("This booking link is closed");
    const { request, link } = found;
    const startsAt = futureInstant(input.startsAt);
    const free = await this.openTimes.hostsFreeAt(
      agency.id,
      [request.hostUserId],
      startsAt,
      request.durationMinutes,
    );
    if (free.length === 0) throw notAnOpenTime();
    const { hostUserId, durationMinutes } = request;
    const outcome = await this.requests.pick(
      agency.id,
      request.id,
      link.id,
      link.tokenHash,
      {
        agencyId: agency.id,
        clientAccountId: request.clientAccountId,
        guestName: request.guestName,
        guestEmail: request.guestEmail,
        hostUserId,
        requestedBy: "client",
        source: "booking",
        requestedByUserId: link.userId,
        topic: request.topic,
        notes: request.notes,
        attendeeMessage: input.message,
        startsAt,
        durationMinutes,
        timeZone: input.timeZone,
        status: "confirmed",
      },
      { hostUserId, startsAt, durationMinutes },
      { ...actor, userId: link.userId },
    );
    if (outcome.kind === "taken") throw notAnOpenTime();
    if (outcome.kind === "closed") throw new ConflictException("This booking link is closed");
    const { meetingId } = outcome;
    await this.notifier.toTeam(agency, meetingId, "picked", link.userId, input.message);
    await this.notifier.toClient(agency, meetingId, "booked", request.hostUserId);
    return this.view(agency, input.token);
  }

  private async found(agency: AgencyRow, token: string): Promise<Found> {
    const found = await this.requests.byToken(agency.id, hashToken(token));
    if (!found) throw notFound();
    return found;
  }

  private toPublic(agency: AgencyRow, found: Found): PublicBooking {
    const { request } = found;
    return {
      agencyName: agencyNameIn(agency, agency.defaultLocale),
      hostName: found.hostName,
      attendeeName: found.attendeeName ?? "",
      topic: request.topic,
      notes: request.notes,
      durationMinutes: request.durationMinutes,
      windowFrom: request.windowFrom,
      windowTo: request.windowTo,
      state: stateOf(found),
      meetingStartsAt: found.meetingStartsAt ? found.meetingStartsAt.toISOString() : null,
    };
  }
}

/** Open until its last day has passed even in UTC-12, the last zone to leave a day. */
function stateOf({ request }: Found): PublicBooking["state"] {
  if (request.status === "picked") return "picked";
  if (request.status !== "open") return "closed";
  return request.windowTo < todayIn("Etc/GMT+12", new Date()) ? "closed" : "open";
}
