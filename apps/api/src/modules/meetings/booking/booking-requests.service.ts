import { ConflictException, Inject, Injectable } from "@nestjs/common";
import type { BookingRequest, CreateBookingRequest } from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { APP_CONFIG, webUrlOf, type AppConfig } from "../../../config";
import { agencyNameIn } from "../../../core/auth/account-tokens/agency-name";
import { todayIn } from "../../../core/time/today-in";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { hashToken, newToken } from "../../../core/auth/tokens";
import { isUuid, notFound } from "../../../core/http/not-found";
import { MailService } from "../../../core/mail/mail.service";
import { ClientsService } from "../../clients/clients.service";
import { AvailabilityService } from "../availability/availability.service";
import { MeetingViewerService } from "../view/meeting-viewer";
import { bookingLinkEmail } from "../notify/meeting.email";
import { addDays } from "../rules/time";
import {
  BookingRequestsRepository,
  type BookingRequestRecord,
} from "./booking-requests.repository";

/** Staff ask a client's owner or a guest to pick one of their open times, by emailed link. */
@Injectable()
export class BookingRequestsService {
  constructor(
    private readonly viewers: MeetingViewerService,
    private readonly requests: BookingRequestsRepository,
    private readonly clients: ClientsService,
    private readonly availability: AvailabilityService,
    private readonly mail: MailService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async mine(agency: AgencyRow, user: UserRow): Promise<BookingRequest[]> {
    const viewer = await this.viewers.booker(agency.id, user);
    return this.forHost(agency, viewer.id);
  }

  async forHost(agency: Pick<AgencyRow, "id" | "timeZone">, userId: string) {
    const today = todayIn(await this.availability.zoneOf(agency, userId), new Date());
    return (await this.requests.ofHost(agency.id, userId)).map((row) =>
      toBookingRequest(row, today),
    );
  }

  async send(agency: AgencyRow, user: UserRow, input: CreateBookingRequest, actor: Actor) {
    await this.issue(agency, user, input, actor);
    return this.mine(agency, user);
  }
  async issue(agency: AgencyRow, user: UserRow, input: CreateBookingRequest, actor: Actor) {
    const viewer = await this.viewers.booker(agency.id, user);
    const recipient = await this.recipientOf(agency, user, input);
    const windowFrom = todayIn(await this.availability.zoneOf(agency, viewer.id), new Date());
    const windowTo = addDays(windowFrom, input.windowDays - 1);
    const token = newToken();
    const id = await this.requests.create(
      agency.id,
      {
        agencyId: agency.id,
        hostUserId: viewer.id,
        ...recipient.attendee,
        topic: input.topic,
        notes: input.notes,
        durationMinutes: input.durationMinutes,
        windowFrom,
        windowTo,
      },
      { email: recipient.email, userId: recipient.userId, tokenHash: hashToken(token) },
      actor,
    );
    this.email(agency, user, input, recipient, windowTo, token);
    return id;
  }

  async openRequest(agency: AgencyRow, user: UserRow, id: string) {
    const viewer = await this.viewers.booker(agency.id, user);
    const found = await this.requests.forHost(agency.id, viewer.id, id);
    if (!found || found.request.status !== "open" || found.link.usedAt) throw notFound();
    return found;
  }

  async prepareResend(agency: AgencyRow, user: UserRow, id: string) {
    const { request, link } = await this.openRequest(agency, user, id);
    const today = todayIn(await this.availability.zoneOf(agency, user.id), new Date());
    if (request.windowTo < today) throw notFound();
    const attendee: CreateBookingRequest["attendee"] = request.clientAccountId
      ? { kind: "client", clientAccountId: request.clientAccountId }
      : { kind: "guest", name: request.guestName!, email: request.guestEmail! };
    const recipient = await this.recipientOf(agency, user, { attendee });
    if (recipient.userId !== link.userId || recipient.email !== link.email) throw notFound();
    return { request, recipient, previous: link.tokenHash };
  }

  async resend(agency: AgencyRow, user: UserRow, id: string, actor: Actor) {
    const { request, recipient, previous } = await this.prepareResend(agency, user, id);
    const token = newToken();
    if (!(await this.requests.rotate(agency.id, user.id, id, previous, hashToken(token), actor)))
      throw notFound();
    this.email(agency, user, request, recipient, request.windowTo, token);
    return id;
  }

  private email(
    agency: AgencyRow,
    user: UserRow,
    input: Pick<BookingRequest, "topic" | "notes" | "durationMinutes">,
    recipient: Awaited<ReturnType<BookingRequestsService["recipientOf"]>>,
    windowTo: string,
    token: string,
  ) {
    const locale = recipient.locale ?? agency.defaultLocale;
    this.mail.sendInBackground(
      bookingLinkEmail({
        locale,
        brand: { name: agencyNameIn(agency, locale), color: agency.brandColor },
        to: recipient.email,
        host: user.name,
        topic: input.topic,
        notes: input.notes,
        durationMinutes: input.durationMinutes,
        windowTo,
        // In the fragment, so the secret never reaches a server log or a Referer header.
        url: webUrlOf(this.config, agency.subdomain, `/book#token=${token}`),
      }),
    );
  }

  async cancel(agency: AgencyRow, user: UserRow, id: string, actor: Actor) {
    const viewer = await this.viewers.booker(agency.id, user);
    if (!isUuid(id) || !(await this.requests.cancel(agency.id, id, viewer.id, actor)))
      throw notFound();
    return this.mine(agency, user);
  }

  /** A client request goes to the account's owner, who answers for it. */
  async recipientOf(
    agency: AgencyRow,
    user: UserRow,
    input: Pick<CreateBookingRequest, "attendee">,
  ) {
    if (input.attendee.kind === "guest") {
      const { name, email } = input.attendee;
      return {
        attendee: { guestName: name, guestEmail: email },
        email,
        userId: null,
        locale: null,
      };
    }
    const { account } = await this.clients.visible(agency.id, user, input.attendee.clientAccountId);
    const owner = await this.requests.ownerOf(agency.id, account.id);
    if (!owner)
      throw new ConflictException({
        code: "no_owner",
        message: "This client has no owner to send it to yet",
      });
    return {
      attendee: { clientAccountId: account.id },
      email: owner.email,
      userId: owner.id,
      locale: owner.locale,
    };
  }
}

export function toBookingRequest(row: BookingRequestRecord, today: string): BookingRequest {
  return {
    id: row.id,
    topic: row.topic,
    notes: row.notes,
    attendee:
      row.clientAccountId !== null
        ? { kind: "client", id: row.clientAccountId, name: row.clientName ?? "" }
        : { kind: "guest", name: row.guestName ?? "", email: row.guestEmail ?? "" },
    host: { id: row.hostUserId, name: row.hostName },
    durationMinutes: row.durationMinutes,
    windowFrom: row.windowFrom,
    windowTo: row.windowTo,
    status: row.status,
    expired: row.status === "open" && row.windowTo < today,
    meetingId: row.meetingId,
    createdAt: row.createdAt.toISOString(),
  };
}
