import { Injectable } from "@nestjs/common";
import {
  calledOffOf,
  PAGE_SIZE,
  readRecord,
  meetingOutput,
  scheduleInput,
  bookingRequestsOutput,
  openTimesInput,
  openTimesOutput,
} from "@cpsdesk/contracts";
import { offsetOf, pageFrom } from "../../../core/http/paging";
import { readTool } from "../../mcp/registry/read-tool";
import { AvailabilityService } from "../availability/availability.service";
import { BookingRequestsService } from "../booking/booking-requests.service";
import { MeetingsService } from "../staff/meetings.service";
import { staffMeetingViewer } from "../view/meeting-viewer";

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
