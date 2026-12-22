import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { clientMeetingsApi, staffMeetingsApi, type MeetingSide } from "./meetings-api";

/** Every meetings query starts with this key, so any write refreshes them all. */
export const MEETINGS = ["meetings"] as const;

export const meetingsBetweenQuery = (side: MeetingSide, from: string, to: string) =>
  queryOptions({
    queryKey: [...MEETINGS, side, "between", from, to],
    queryFn: () => (side === "staff" ? staffMeetingsApi : clientMeetingsApi).between(from, to),
    placeholderData: keepPreviousData,
  });

export const upcomingMeetingsQuery = (side: MeetingSide, enabled = true) =>
  queryOptions({
    queryKey: [...MEETINGS, side, "upcoming"],
    queryFn: () => (side === "staff" ? staffMeetingsApi : clientMeetingsApi).upcoming(),
    enabled,
  });

/** One meeting whatever its status, for a link to it. */
export const meetingQuery = (side: MeetingSide, id: string) =>
  queryOptions({
    queryKey: [...MEETINGS, side, "one", id],
    queryFn: () => (side === "staff" ? staffMeetingsApi : clientMeetingsApi).read(id),
  });

export const calledOffMeetingsQuery = (side: MeetingSide) =>
  queryOptions({
    queryKey: [...MEETINGS, side, "cancelled"],
    queryFn: () => (side === "staff" ? staffMeetingsApi : clientMeetingsApi).calledOff(),
  });

export const openTimesQuery = (
  side: MeetingSide,
  from: string,
  to: string,
  duration: number,
  zone: string,
) =>
  queryOptions({
    queryKey: [...MEETINGS, side, "open-times", from, to, duration, zone],
    queryFn: () =>
      (side === "staff" ? staffMeetingsApi : clientMeetingsApi).openTimes(from, to, duration, zone),
    placeholderData: keepPreviousData,
  });

export const availabilityQuery = queryOptions({
  queryKey: [...MEETINGS, "availability"],
  queryFn: staffMeetingsApi.availability,
});

export const bookingRequestsQuery = queryOptions({
  queryKey: [...MEETINGS, "booking-requests"],
  queryFn: staffMeetingsApi.bookingRequests,
});

export const clientProfileMeetingsQuery = (clientId: string, from: string, to: string) =>
  queryOptions({
    queryKey: [...MEETINGS, "client-profile", clientId, from, to],
    queryFn: () => staffMeetingsApi.ofClient(clientId, from, to),
    placeholderData: keepPreviousData,
  });
