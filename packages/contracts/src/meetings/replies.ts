/* What the API answers about meetings. Labels follow viewerState, so each role reads its own words. */
import { z } from "zod";
import { BOOKING_REQUEST_STATUSES, MEETING_SOURCES, MEETING_STATUSES } from "./limits";
import { saveAvailabilitySchema } from "./requests";

export const meetingStatusSchema = z.enum(MEETING_STATUSES);
export type MeetingStatus = z.infer<typeof meetingStatusSchema>;

export const meetingSourceSchema = z.enum(MEETING_SOURCES);
export type MeetingSource = z.infer<typeof meetingSourceSchema>;

/**
 * Where a meeting stands for whoever is looking: waiting on them to answer,
 * waiting on the other side, or settled.
 */
export const meetingViewerStateSchema = z.enum([
  "needs_answer",
  "waiting_on_them",
  "confirmed",
  "declined",
  "cancelled",
]);
export type MeetingViewerState = z.infer<typeof meetingViewerStateSchema>;

/** What the viewer may do with it now. The API checks again on every write. */
export const meetingActionSchema = z.enum([
  "confirm",
  "set_time",
  "decline",
  "edit",
  "withdraw",
  "cancel",
]);
export type MeetingAction = z.infer<typeof meetingActionSchema>;

const personSchema = z.object({ id: z.uuid(), name: z.string() });
export type MeetingPerson = z.infer<typeof personSchema>;

export const meetingAttendeeSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("client"),
    id: z.uuid(),
    name: z.string(),
    /** Who on the client's team it's with; null leaves it to the account's owner. */
    member: personSchema.nullable(),
  }),
  z.object({ kind: z.literal("guest"), name: z.string(), email: z.string() }),
]);
export type MeetingAttendee = z.infer<typeof meetingAttendeeSchema>;

export const meetingSchema = z.object({
  id: z.uuid(),
  topic: z.string(),
  notes: z.string().nullable(),
  /** When it is; all four are null while a client's request waits for staff to set a time. */
  startsAt: z.iso.datetime({ offset: true }).nullable(),
  endsAt: z.iso.datetime({ offset: true }).nullable(),
  durationMinutes: z.number().int().positive().nullable(),
  timeZone: z.string().nullable(),
  status: meetingStatusSchema,
  source: meetingSourceSchema,
  requestedBy: z.enum(["staff", "client"]),
  /** Who first asked for it; null once their account is closed. */
  requester: personSchema.nullable(),
  attendee: meetingAttendeeSchema,
  /** Null while a client's request waits for someone on the team to take it. */
  host: personSchema.nullable(),
  answeredBy: personSchema.nullable(),
  answeredAt: z.iso.datetime({ offset: true }).nullable(),
  attendeeMessage: z.string().nullable(),
  cancelReason: z.string().nullable(),
  /** Null unless cancelled, and for meetings cancelled before this was kept. */
  cancelledBy: personSchema.nullable(),
  cancelledAt: z.iso.datetime({ offset: true }).nullable(),
  version: z.number().int().positive(),
  viewerState: meetingViewerStateSchema,
  actions: z.array(meetingActionSchema),
});
export type Meeting = z.infer<typeof meetingSchema>;

/** A calendar range of meetings, with the counts the tabs show over everything the viewer may see. */
export const meetingListSchema = z.object({
  items: z.array(meetingSchema),
  counts: z.object({
    needsAnswer: z.number().int().nonnegative(),
    waitingOnThem: z.number().int().nonnegative(),
    upcoming: z.number().int().nonnegative(),
  }),
});
export type MeetingList = z.infer<typeof meetingListSchema>;

export const createdMeetingSchema = z.object({ id: z.uuid() });
export type CreatedMeeting = z.infer<typeof createdMeetingSchema>;

/** Times that can be picked, in the order they come. */
export const openTimesSchema = z.object({
  timeZone: z.string(),
  slots: z.array(z.object({ startsAt: z.iso.datetime({ offset: true }) })),
});
export type OpenTimes = z.infer<typeof openTimesSchema>;

export const availabilitySchema = saveAvailabilitySchema.extend({
  /** False until the staff member saves their hours for the first time. */
  saved: z.boolean(),
});
export type Availability = z.infer<typeof availabilitySchema>;

/** Pickers on the New appointment dialog. */
export const meetingFormOptionsSchema = z.object({
  clients: z.array(personSchema),
  canBook: z.boolean(),
});
export type MeetingFormOptions = z.infer<typeof meetingFormOptionsSchema>;

export const bookingRequestStatusSchema = z.enum(BOOKING_REQUEST_STATUSES);
export type BookingRequestStatus = z.infer<typeof bookingRequestStatusSchema>;

export const bookingRequestSchema = z.object({
  id: z.uuid(),
  topic: z.string(),
  notes: z.string().nullable(),
  attendee: meetingAttendeeSchema,
  host: personSchema,
  durationMinutes: z.number().int().positive(),
  windowFrom: z.iso.date(),
  windowTo: z.iso.date(),
  status: bookingRequestStatusSchema,
  /** Open, but its last day has passed. */
  expired: z.boolean(),
  meetingId: z.uuid().nullable(),
  createdAt: z.iso.datetime({ offset: true }),
});
export type BookingRequest = z.infer<typeof bookingRequestSchema>;

/** What the emailed booking link shows before anyone signs in. */
export const publicBookingSchema = z.object({
  agencyName: z.string(),
  hostName: z.string(),
  attendeeName: z.string(),
  topic: z.string(),
  notes: z.string().nullable(),
  durationMinutes: z.number().int().positive(),
  windowFrom: z.iso.date(),
  windowTo: z.iso.date(),
  state: z.enum(["open", "picked", "closed"]),
  /** The picked time, once there is one. */
  meetingStartsAt: z.iso.datetime({ offset: true }).nullable(),
});
export type PublicBooking = z.infer<typeof publicBookingSchema>;
