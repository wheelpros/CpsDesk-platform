import {
  availabilitySchema,
  bookingRequestSchema,
  createdMeetingSchema,
  meetingListSchema,
  meetingSchema,
  openTimesSchema,
  publicBookingSchema,
  type AnswerMeeting,
  type Availability,
  type BookingOpenTimes,
  type BookingRequest,
  type CancelMeeting,
  type CreateBookingRequest,
  type CreatedMeeting,
  type CreateMeeting,
  type EditMeeting,
  type EditMeetingRequest,
  type Meeting,
  type MeetingList,
  type OpenTimes,
  type PickBookingLinkTime,
  type PublicBooking,
  type RequestMeeting,
  type SaveAvailability,
} from "@cpsdesk/contracts";
import { z } from "zod";
import { request, send } from "@/shared/lib/api";

const range = (from: string, to: string) => new URLSearchParams({ from, to });
const openTimesPath = (path: string, from: string, to: string, duration: number, zone: string) =>
  `${path}?${new URLSearchParams({ from, to, duration: String(duration), zone })}`;

/** The staff Appointments page. */
export const staffMeetingsApi = {
  between: (from: string, to: string): Promise<MeetingList> =>
    request(meetingListSchema, `/meetings?${range(from, to)}`),
  upcoming: (): Promise<MeetingList> => request(meetingListSchema, "/meetings/upcoming"),
  calledOff: (): Promise<Meeting[]> => request(z.array(meetingSchema), "/meetings/cancelled"),
  read: (id: string): Promise<Meeting> => request(meetingSchema, `/meetings/${id}`),
  create: (input: CreateMeeting): Promise<CreatedMeeting> =>
    request(createdMeetingSchema, "/meetings", send("POST", input)),
  edit: (id: string, input: EditMeeting): Promise<Meeting> =>
    request(meetingSchema, `/meetings/${id}`, send("PUT", input)),
  answer: (id: string, input: AnswerMeeting): Promise<Meeting> =>
    request(meetingSchema, `/meetings/${id}/answer`, send("POST", input)),
  cancel: (id: string, input: CancelMeeting): Promise<Meeting> =>
    request(meetingSchema, `/meetings/${id}/cancel`, send("POST", input)),
  availability: (): Promise<Availability> => request(availabilitySchema, "/meetings/availability"),
  saveAvailability: (input: SaveAvailability): Promise<Availability> =>
    request(availabilitySchema, "/meetings/availability", send("PUT", input)),
  openTimes: (from: string, to: string, duration: number, zone: string): Promise<OpenTimes> =>
    request(openTimesSchema, openTimesPath("/meetings/open-times", from, to, duration, zone)),
  bookingRequests: (): Promise<BookingRequest[]> =>
    request(z.array(bookingRequestSchema), "/meetings/booking-requests"),
  sendBookingRequest: (input: CreateBookingRequest): Promise<BookingRequest[]> =>
    request(z.array(bookingRequestSchema), "/meetings/booking-requests", send("POST", input)),
  cancelBookingRequest: (id: string): Promise<BookingRequest[]> =>
    request(z.array(bookingRequestSchema), `/meetings/booking-requests/${id}/cancel`, send("POST")),
  ofClient: (clientId: string, from: string, to: string): Promise<MeetingList> =>
    request(meetingListSchema, `/clients/${clientId}/meetings?${range(from, to)}`),
};

/** The client's meetings, on their Dashboard. */
export const clientMeetingsApi = {
  between: (from: string, to: string): Promise<MeetingList> =>
    request(meetingListSchema, `/my-meetings?${range(from, to)}`),
  upcoming: (): Promise<MeetingList> => request(meetingListSchema, "/my-meetings/upcoming"),
  calledOff: (): Promise<Meeting[]> => request(z.array(meetingSchema), "/my-meetings/cancelled"),
  read: (id: string): Promise<Meeting> => request(meetingSchema, `/my-meetings/${id}`),
  openTimes: (from: string, to: string, duration: number, zone: string): Promise<OpenTimes> =>
    request(openTimesSchema, openTimesPath("/my-meetings/open-times", from, to, duration, zone)),
  request: (input: RequestMeeting): Promise<CreatedMeeting> =>
    request(createdMeetingSchema, "/my-meetings", send("POST", input)),
  edit: (id: string, input: EditMeetingRequest): Promise<Meeting> =>
    request(meetingSchema, `/my-meetings/${id}`, send("PUT", input)),
  answer: (id: string, input: AnswerMeeting): Promise<Meeting> =>
    request(meetingSchema, `/my-meetings/${id}/answer`, send("POST", input)),
  withdraw: (id: string, input: CancelMeeting): Promise<Meeting> =>
    request(meetingSchema, `/my-meetings/${id}/withdraw`, send("POST", input)),
  cancel: (id: string, input: CancelMeeting): Promise<Meeting> =>
    request(meetingSchema, `/my-meetings/${id}/cancel`, send("POST", input)),
};

/** The emailed booking link. The token goes in the body, never the URL. */
export const publicBookingApi = {
  view: (token: string): Promise<PublicBooking> =>
    request(publicBookingSchema, "/booking/view", send("POST", { token })),
  openTimes: (input: BookingOpenTimes): Promise<OpenTimes> =>
    request(openTimesSchema, "/booking/open-times", send("POST", input)),
  pick: (input: PickBookingLinkTime): Promise<PublicBooking> =>
    request(publicBookingSchema, "/booking/pick", send("POST", input)),
};

export type MeetingSide = "staff" | "client";
