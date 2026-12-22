import { Injectable } from "@nestjs/common";
import type { CreateMeeting, Meeting } from "@cpsdesk/contracts";
import { change, requireChange, type ChangeContext } from "../mcp/changes/change";
import type { RecordFacts } from "../mcp/changes/record-names";
import { memberOf } from "../clients/client-members";
import { ClientsService } from "../clients/clients.service";
import { MeetingsService } from "./staff/meetings.service";
import { BookingRequestsService } from "./booking/booking-requests.service";
import type { BookingRequestRow } from "./booking/booking-requests.repository";
import { MeetingNotifier } from "./notify/meeting-notifier";
import { futureInstant } from "./rules/future-instant";

const described = ({ id, topic, attendee, startsAt, timeZone }: Meeting) => ({
  names: { [id]: topic },
  about: { attendee: attendee.name, startsAt, timeZone },
});
const invited = ({ id, topic, guestName, guestEmail, clientAccountId }: BookingRequestRow) => {
  const about: RecordFacts = clientAccountId ? { clientAccountId } : { guestName, guestEmail };
  return { names: { [id]: topic }, about };
};

@Injectable()
export class AppointmentsChanges {
  constructor(
    private readonly notifier: MeetingNotifier,
    private readonly meetings: MeetingsService,
    private readonly bookings: BookingRequestsService,
    private readonly clients: ClientsService,
  ) {}
  tools() {
    return [
      change(
        "propose_meeting",
        "Propose a time for a client to confirm. memberId picks who; null asks the account owner.",
        (ctx, input) => this.create(ctx, { ...input, mode: "proposal", force: false }),
      ),
      change(
        "add_meeting",
        "Book a confirmed meeting and notify the guest or the client's memberId (null: account owner).",
        (ctx, input) => this.create(ctx, { ...input, mode: "direct", force: false }),
      ),
      change(
        "respond_to_meeting",
        "Confirm or decline a client meeting request.",
        async ({ agency, user, actor }, { id, ...fields }) => {
          const meeting = await this.meetings.read(agency.id, user, id);
          requireChange(meeting.actions.includes(fields.answer));
          return {
            state: [meeting, await this.notifier.clientAudience(agency.id, id, user.id)],
            ...described(meeting),
            apply: async () => {
              await this.meetings.respond(
                agency,
                user,
                id,
                { ...fields, version: meeting.version, force: false },
                actor,
              );
              return id;
            },
          };
        },
      ),
      change(
        "cancel_meeting",
        "Cancel the meeting and notify the attendee.",
        async ({ agency, user, actor }, { id, reason }) => {
          const meeting = await this.meetings.read(agency.id, user, id);
          requireChange(meeting.actions.includes("cancel"));
          return {
            state: [meeting, await this.notifier.clientAudience(agency.id, id, user.id)],
            ...described(meeting),
            apply: async () =>
              (
                await this.meetings.cancel(
                  agency,
                  user,
                  id,
                  { reason, version: meeting.version },
                  actor,
                )
              ).id,
          };
        },
      ),
      change(
        "send_booking_request",
        "Email a booking link to a guest or the client's memberId (null: account owner).",
        async ({ agency, user, actor }, input) => {
          const recipient = await this.bookings.recipientOf(agency, user, input);
          return {
            state: recipient,
            names: recipient.userId ? { [recipient.userId]: recipient.name } : {},
            apply: () => this.bookings.issue(agency, user, input, actor),
          };
        },
      ),
      change(
        "withdraw_booking_request",
        "Withdraw your open booking request and invalidate the link.",
        async ({ agency, user, actor }, { id }) => {
          const { request } = await this.bookings.openRequest(agency, user, id);
          return {
            state: request,
            ...invited(request),
            apply: async () => {
              await this.bookings.cancel(agency, user, id, actor);
              return id;
            },
          };
        },
      ),
      change(
        "resend_booking_request",
        "Email a replacement link to the same recipient. The old link stops working.",
        async ({ agency, user, actor }, { id }) => {
          const state = await this.bookings.prepareResend(agency, user, id);
          return {
            state,
            ...invited(state.request),
            apply: () => this.bookings.resend(agency, user, id, actor),
          };
        },
      ),
    ];
  }
  private async create({ agency, user, actor }: ChangeContext, input: CreateMeeting) {
    futureInstant(input.startsAt);
    const attendee = input.attendee;
    const client =
      attendee.kind === "client"
        ? await this.clients.visible(agency.id, user, attendee.clientAccountId)
        : null;
    const member =
      client && attendee.kind === "client" && attendee.memberId
        ? memberOf(client, attendee.memberId)
        : (client?.owner?.user ?? null);
    return {
      state: client ? [client.account, member?.id, member?.email] : attendee,
      names: member ? { [member.id]: member.name } : {},
      apply: async () => (await this.meetings.create(agency, user, input, actor)).id,
    };
  }
}
