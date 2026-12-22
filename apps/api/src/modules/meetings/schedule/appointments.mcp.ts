import { Injectable } from "@nestjs/common";
import {
  calledOffOf,
  type MeetingAttendee,
  PAGE_SIZE,
  readRecord,
  meetingOutput,
  scheduleInput,
  bookingRequestsOutput,
  openTimesInput,
  clientPeopleOutput,
  teamInput,
  openTimesOutput,
} from "@cpsdesk/contracts";
import { offsetOf, pageFrom } from "../../../core/http/paging";
import { readTool } from "../../mcp/registry/read-tool";
import { ClientsService } from "../../clients/clients.service";
import { AvailabilityService } from "../availability/availability.service";
import { BookingRequestsService } from "../booking/booking-requests.service";
import { MeetingsService } from "../staff/meetings.service";
import { staffMeetingViewer } from "../view/meeting-viewer";

const memberNameOf = (attendee: MeetingAttendee) =>
  attendee.kind === "client" ? (attendee.member?.name ?? null) : null;

function slice<T>(rows: T[], page: number) {
  const offset = offsetOf(page);
  return pageFrom(rows.slice(offset, offset + PAGE_SIZE), rows.length, page);
}

@Injectable()
export class AppointmentReads {
  constructor(
    private readonly meetings: MeetingsService,
    private readonly bookings: BookingRequestsService,
    private readonly availability: AvailabilityService,
    private readonly clients: ClientsService,
  ) {}

  tools() {
    return [
      readTool(
        "get_meeting",
        "Get one visible meeting by ID, including participants, whether it needs your answer, and who called it off and why.",
        readRecord,
        meetingOutput,
        async (p, q, holds) => {
          const viewer = staffMeetingViewer(p.userId, holds);
          const meeting = await this.meetings.readFor(p.agencyId, viewer, q.id);
          const calledOff = calledOffOf(meeting);
          const {
            id,
            topic,
            startsAt,
            endsAt,
            durationMinutes,
            timeZone,
            status,
            viewerState,
            requestedBy,
            host,
            attendee,
          } = meeting;
          return {
            id,
            topic,
            startsAt,
            endsAt,
            durationMinutes,
            timeZone,
            status,
            viewerState,
            requestedBy,
            hostName: host?.name ?? null,
            attendeeName: attendee.name,
            memberName: memberNameOf(attendee),
            calledOff: calledOff && {
              by: calledOff.by,
              at: calledOff.at,
              reason: calledOff.reason,
            },
          };
        },
      ),
      readTool(
        "list_booking_requests",
        "List the latest 50 requests you sent to pick a time and who each was sent to, newest first.",
        scheduleInput,
        bookingRequestsOutput,
        async (p, q) => {
          const rows = await this.bookings.forHost(
            { id: p.agencyId, timeZone: p.timeZone },
            p.userId,
          );
          return slice(
            rows.map((row) => ({
              id: row.id,
              topic: row.topic,
              attendeeName: row.attendee.name,
              memberName: memberNameOf(row.attendee),
              windowFrom: row.windowFrom,
              windowTo: row.windowTo,
              durationMinutes: row.durationMinutes,
              status: row.status,
              expired: row.expired,
            })),
            q.page,
          );
        },
      ),
      readTool(
        "list_client_people",
        "List who has joined a visible client's account by client ID, for memberId when booking. Names and job titles only.",
        teamInput,
        clientPeopleOutput,
        async (p, q, holds) => {
          const scope = { viewerId: p.userId, seesAll: holds.has("clients.view_all") };
          return slice(await this.clients.membersWithin(p.agencyId, scope, q.id), q.page);
        },
      ),
      readTool(
        "get_open_times",
        "Find free times for you or a staff host ID over up to 42 days inclusive. Duration is in minutes. Zone defaults to your calendar.",
        openTimesInput,
        openTimesOutput,
        async (p, q) => {
          const { timeZone, slots } = await this.availability.openTimesFor(
            { id: p.agencyId, timeZone: p.timeZone },
            p.userId,
            q,
          );
          return { ...slice(slots, q.page), timeZone };
        },
      ),
    ];
  }
}
