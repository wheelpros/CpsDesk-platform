import { ConflictException, Injectable } from "@nestjs/common";
import { pageOfItems } from "../../../core/http/paging";
import type {
  BookingOpenTimes,
  OpenTimes,
  PickBookingLinkTime,
  PickBookingTime,
  PublicBooking,
} from "@cpsdesk/contracts";
import { AvailabilityService } from "../availability/availability.service";
import { afterCommit, type Actor, type AgencyRow } from "@cpsdesk/db";
import { hashToken } from "../../../core/auth/tokens";
import { isUuid, notFound } from "../../../core/http/not-found";
import { agencyNameIn } from "../../../core/auth/account-tokens/agency-name";
import { todayIn } from "../../../core/time/today-in";
import { OpenTimesService } from "../availability/open-times.service";
import { notAnOpenTime } from "../rules/meeting-errors";
import { futureInstant } from "../rules/future-instant";
import { MeetingNotifier } from "../notify/meeting-notifier";
import { BookingRequestsRepository } from "./booking-requests.repository";

type Recipient = Awaited<ReturnType<BookingRequestsRepository["forRecipient"]>>[number];
type Found = NonNullable<Awaited<ReturnType<BookingRequestsRepository["byToken"]>>>;

/**
 * The page behind an emailed booking link, open to anyone holding the link.
 * Picking a time books it straight in: it was one of the host's open times.
 */
@Injectable()
export class PublicBookingService {
  constructor(
    private readonly availability: AvailabilityService,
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
    await this.book(agency, found, input, actor);
    return this.view(agency, input.token);
  }

  async inbox(
    agency: Pick<AgencyRow, "id" | "timeZone">,
    accountId: string,
    userId: string,
    page: number,
    slotPage: number,
    id?: string,
  ) {
    if (id !== undefined && !isUuid(id)) throw notFound();
    const rows = await this.requests.forRecipient(
      agency.id,
      accountId,
      userId,
      (page - 1) * 10,
      id,
    );
    if (id && !rows.length) throw notFound();
    const items = await Promise.all(
      rows.slice(0, 10).map(async (row) => {
        const { request, hostName } = row;
        const zone = await this.availability.zoneOf(agency, request.hostUserId);
        const state = stateOf(row);
        const times =
          id && state === "open"
            ? await this.openTimes.of(
                agency.id,
                [request.hostUserId],
                {
                  from: request.windowFrom,
                  to: request.windowTo,
                  duration: request.durationMinutes,
                },
                zone,
              )
            : undefined;
        return {
          id: request.id,
          topic: request.topic,
          hostName,
          state,
          durationMinutes: request.durationMinutes,
          windowFrom: request.windowFrom,
          windowTo: request.windowTo,
          timeZone: zone,
          slots: times ? pageOfItems(times.slots, slotPage) : undefined,
        };
      }),
    );
    return { items, hasMore: rows.length > 10 };
  }

  async planPick(
    agency: AgencyRow,
    accountId: string,
    userId: string,
    id: string,
    input: PickBookingTime,
    actor: Actor,
  ) {
    const [found] = await this.requests.forRecipient(agency.id, accountId, userId, 0, id);
    if (!found || stateOf(found) !== "open") throw notFound();
    const { request, hostName, link } = found;
    const zone = await this.availability.zoneOf(agency, request.hostUserId);
    const startsAt = futureInstant(input.startsAt);
    const day = todayIn(zone, startsAt);
    if (
      day < request.windowFrom ||
      day > request.windowTo ||
      !(
        await this.openTimes.hostsFreeAt(
          agency.id,
          [request.hostUserId],
          startsAt,
          request.durationMinutes,
        )
      ).length
    )
      throw notAnOpenTime();
    return {
      state: [request, link.tokenHash, zone],
      names: { [id]: request.topic },
      about: { host: hostName, durationMinutes: String(request.durationMinutes) },
      apply: () => this.book(agency, found, input, actor),
    };
  }

  private async book(agency: AgencyRow, found: Recipient, input: PickBookingTime, actor: Actor) {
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
        attendeeUserId: request.attendeeUserId,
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
    await afterCommit(async () => {
      await this.notifier.toTeam(agency, meetingId, "picked", link.userId, input.message);
      await this.notifier.toClient(agency, meetingId, "booked", request.hostUserId);
    });
    return meetingId;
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

/**
 * Open until its last day has passed even in UTC-12, the last zone to leave a
 * day, and while the person it books time with still works here.
 */
function stateOf({ request, hostStatus }: Recipient): PublicBooking["state"] {
  if (request.status === "picked") return "picked";
  if (request.status !== "open" || hostStatus !== "active") return "closed";
  return request.windowTo < todayIn("Etc/GMT+12", new Date()) ? "closed" : "open";
}
