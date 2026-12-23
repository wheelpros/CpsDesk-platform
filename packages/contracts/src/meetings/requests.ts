/* What the calendar and meetings pages send. */
import { z } from "zod";
import { emailSchema, optionalText } from "../shared/contact-fields";
import { timeZoneSchema } from "../shared/time-zone";
import { calendarQuerySchema } from "../dashboard/requests";
import {
  BOOKING_WINDOW_DAYS,
  DAY_RANGE_LIMIT,
  GUEST_NAME_MAX_LENGTH,
  MEETING_CANCEL_REASON_MAX_LENGTH,
  MEETING_DURATIONS,
  MEETING_MESSAGE_MAX_LENGTH,
  MEETING_NOTES_MAX_LENGTH,
  MEETING_TOPIC_MAX_LENGTH,
  SLOT_MINUTES,
  TIME_OFF_LABEL_MAX_LENGTH,
  TIME_OFF_LIMIT,
  WEEKDAYS,
} from "./limits";

/** An instant with its offset, as the pickers send it. */
export const instantSchema = z.iso.datetime({ offset: true });

const topicSchema = z.string().trim().min(1).max(MEETING_TOPIC_MAX_LENGTH);
const durationSchema = z.literal(MEETING_DURATIONS);
const versionSchema = z.number().int().positive();

/** ?from=&to= on any meetings calendar: both days included, at most six weeks. */
export const meetingsQuerySchema = calendarQuerySchema;
export type MeetingsQuery = z.infer<typeof meetingsQuerySchema>;

/** memberId says who on the client's team it's with; without one it's the account's owner. */
export const meetingAttendeeInputSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("client"),
    clientAccountId: z.uuid(),
    memberId: z.uuid().nullable().default(null),
  }),
  z.object({
    kind: z.literal("guest"),
    name: z.string().trim().min(1).max(GUEST_NAME_MAX_LENGTH),
    email: emailSchema,
  }),
]);
export type MeetingAttendeeInput = z.infer<typeof meetingAttendeeInputSchema>;

/**
 * Staff add a meeting outright (direct) or send it to someone at a client to
 * confirm (proposal). A guest can't sign in to answer, so only direct suits one.
 * force books it even when it overlaps the host's other meetings.
 */
export const createMeetingSchema = z
  .object({
    mode: z.enum(["direct", "proposal"]),
    attendee: meetingAttendeeInputSchema,
    topic: topicSchema,
    notes: optionalText(MEETING_NOTES_MAX_LENGTH).default(null),
    startsAt: instantSchema,
    durationMinutes: durationSchema,
    timeZone: timeZoneSchema,
    force: z.boolean().default(false),
  })
  .refine(({ mode, attendee }) => mode === "direct" || attendee.kind === "client", {
    message: "Send a booking link to a guest instead",
    path: ["mode"],
  });
export type CreateMeeting = z.infer<typeof createMeetingSchema>;

/**
 * Moving or rewording a meeting, or handing it to another of the client's
 * people: memberId left out keeps whoever it's with. The version guards against two people editing at once.
 */
export const editMeetingSchema = z.object({
  topic: topicSchema,
  memberId: z.uuid().optional(),
  notes: optionalText(MEETING_NOTES_MAX_LENGTH).default(null),
  startsAt: instantSchema,
  durationMinutes: durationSchema,
  timeZone: timeZoneSchema,
  version: versionSchema,
  force: z.boolean().default(false),
});
export type EditMeeting = z.infer<typeof editMeetingSchema>;

/**
 * Staff give a client's request its time, and either book it or send it back
 * to be confirmed. memberId left out keeps it with whoever asked.
 */
export const setMeetingTimeSchema = editMeetingSchema.extend({
  mode: createMeetingSchema.shape.mode,
});
export type SetMeetingTime = z.infer<typeof setMeetingTimeSchema>;

export const answerMeetingSchema = z.object({
  answer: z.enum(["confirm", "decline"]),
  message: optionalText(MEETING_MESSAGE_MAX_LENGTH).default(null),
  version: versionSchema,
  /** Staff confirming a time that overlaps another of the host's meetings anyway. */
  force: z.boolean().default(false),
});
export type AnswerMeeting = z.infer<typeof answerMeetingSchema>;

/** Cancelling a meeting, or a client withdrawing their own request. */
export const cancelMeetingSchema = z.object({
  reason: optionalText(MEETING_CANCEL_REASON_MAX_LENGTH).default(null),
  version: versionSchema,
});
export type CancelMeeting = z.infer<typeof cancelMeetingSchema>;

/** A client asks to meet; the team sets the time. */
export const requestMeetingSchema = z.object({
  topic: topicSchema,
  notes: optionalText(MEETING_NOTES_MAX_LENGTH).default(null),
});
export type RequestMeeting = z.infer<typeof requestMeetingSchema>;

/** A client changes their own request while it's still pending. */
export const editMeetingRequestSchema = requestMeetingSchema.extend({ version: versionSchema });
export type EditMeetingRequest = z.infer<typeof editMeetingRequestSchema>;

/**
 * ?from=&to=&duration= on open times, the days read in zone= (the browser's);
 * host= for staff looking at a teammate's.
 */
export const openTimesQuerySchema = z.object({
  from: z.iso.date(),
  to: z.iso.date(),
  duration: z.coerce.number().pipe(durationSchema).catch(30),
  host: z.uuid().optional().catch(undefined),
  zone: timeZoneSchema.optional().catch(undefined),
});
export type OpenTimesQuery = z.infer<typeof openTimesQuerySchema>;

const clockSchema = z.string().regex(/^([01][0-9]|2[0-3]):[0-5][0-9]$/, "Use HH:MM");
const minutesOf = (clock: string) => Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3));

const dayRangesSchema = z
  .array(z.tuple([clockSchema, clockSchema]))
  .max(DAY_RANGE_LIMIT)
  .refine((ranges) => ranges.every(([from, to]) => minutesOf(from) < minutesOf(to)), {
    message: "Each range must end after it starts",
  })
  .refine(
    (ranges) => {
      const sorted = [...ranges].sort(([a], [b]) => minutesOf(a) - minutesOf(b));
      return sorted.every(
        ([from], i) => i === 0 || minutesOf(from) >= minutesOf(sorted[i - 1]![1]),
      );
    },
    { message: "Ranges on one day can't overlap" },
  );

export const weeklyHoursSchema = z.object(
  Object.fromEntries(WEEKDAYS.map((day) => [day, dayRangesSchema])) as Record<
    (typeof WEEKDAYS)[number],
    typeof dayRangesSchema
  >,
);
export type WeeklyHoursInput = z.infer<typeof weeklyHoursSchema>;

export const timeOffSchema = z
  .object({
    dateFrom: z.iso.date(),
    dateTo: z.iso.date(),
    label: optionalText(TIME_OFF_LABEL_MAX_LENGTH).default(null),
  })
  .refine(({ dateFrom, dateTo }) => dateTo >= dateFrom, {
    message: "Time off must end on or after its first day",
    path: ["dateTo"],
  });
export type TimeOff = z.infer<typeof timeOffSchema>;

export const saveAvailabilitySchema = z.object({
  timeZone: timeZoneSchema,
  slotMinutes: z.literal(SLOT_MINUTES),
  bufferMinutes: z.number().int().min(0).max(60),
  noticeHours: z.number().int().min(0).max(168),
  horizonDays: z.number().int().min(1).max(90),
  weekly: weeklyHoursSchema,
  timeOff: z.array(timeOffSchema).max(TIME_OFF_LIMIT),
});
export type SaveAvailability = z.infer<typeof saveAvailabilitySchema>;

/** Staff send someone at a client or a guest a link to pick one of their open times. */
export const createBookingRequestSchema = z.object({
  attendee: meetingAttendeeInputSchema,
  topic: topicSchema,
  notes: optionalText(MEETING_NOTES_MAX_LENGTH).default(null),
  durationMinutes: durationSchema,
  windowDays: z.literal(BOOKING_WINDOW_DAYS),
});
export type CreateBookingRequest = z.infer<typeof createBookingRequestSchema>;

/** Picking a time from a booking request, signed in or through the emailed link. */
export const pickBookingTimeSchema = z.object({
  startsAt: instantSchema,
  timeZone: timeZoneSchema,
  message: optionalText(MEETING_MESSAGE_MAX_LENGTH).default(null),
});
export type PickBookingTime = z.infer<typeof pickBookingTimeSchema>;

/** The secret from a booking link. It travels in the body, never in a URL the server logs. */
const bookingToken = z.string().min(20).max(200);

export const bookingLinkSchema = z.object({ token: bookingToken });
export type BookingLink = z.infer<typeof bookingLinkSchema>;

export const bookingOpenTimesSchema = z.object({
  token: bookingToken,
  from: z.iso.date(),
  to: z.iso.date(),
  zone: timeZoneSchema,
});
export type BookingOpenTimes = z.infer<typeof bookingOpenTimesSchema>;

export const pickBookingLinkTimeSchema = pickBookingTimeSchema.extend({ token: bookingToken });
export type PickBookingLinkTime = z.infer<typeof pickBookingLinkTimeSchema>;
