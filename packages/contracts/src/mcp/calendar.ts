import { z } from "zod";
import { calendarQuerySchema } from "../dashboard/requests";
import { MEETING_DURATIONS } from "../meetings/limits";
import { clientMemberSchema } from "../clients/replies";
import { bookingRequestSchema, meetingSchema } from "../meetings/replies";
import { timeZoneSchema } from "../shared/time-zone";
import { readPage, readPageOf, recordInput } from "./paging";

export const meetingOutput = meetingSchema
  .pick({
    id: true,
    topic: true,
    startsAt: true,
    endsAt: true,
    durationMinutes: true,
    timeZone: true,
    status: true,
    viewerState: true,
    requestedBy: true,
  })
  .extend({
    hostName: z.string().nullable(),
    attendeeName: z.string(),
    /** Who at the client it's with; null for guests and when it's left to the owner. */
    memberName: z.string().nullable(),
    /** Who cancelled or declined it, when and why; null while it is still on. */
    calledOff: z
      .object({
        by: z.string().nullable(),
        at: meetingSchema.shape.cancelledAt,
        reason: z.string().nullable(),
      })
      .strict()
      .nullable(),
  })
  .strict();

export const bookingRequestsOutput = readPageOf(
  bookingRequestSchema
    .pick({
      id: true,
      topic: true,
      windowFrom: true,
      windowTo: true,
      durationMinutes: true,
      status: true,
      expired: true,
    })
    .extend({ attendeeName: z.string(), memberName: z.string().nullable() })
    .strict(),
);

export const clientPeopleOutput = readPageOf(clientMemberSchema.strict());

export const openTimesInput = calendarQuerySchema
  .safeExtend({
    page: readPage,
    duration: z.literal(MEETING_DURATIONS).default(30),
    host: recordInput.shape.id.optional(),
    zone: timeZoneSchema.optional(),
  })
  .strict();
export const openTimesOutput = readPageOf(z.strictObject({ startsAt: z.iso.datetime() })).extend({
  timeZone: timeZoneSchema,
});
