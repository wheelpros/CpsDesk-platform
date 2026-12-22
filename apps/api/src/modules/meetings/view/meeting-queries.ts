import {
  CALLED_OFF_LIST_DAYS,
  type Meeting,
  type MeetingList,
  type MeetingsQuery,
} from "@cpsdesk/contracts";
import { isUuid, notFound } from "../../../core/http/not-found";
import { countsOf, toMeeting } from "./meeting-view";
import type { MeetingViewer } from "./meeting-viewer";
import type { MeetingRecord } from "../meeting-record";
import type { MeetingsRepository } from "../meetings.repository";
import { rangeOf } from "../rules/time";

const DAY_MS = 86_400_000;

/* Reads shared by the staff and client sides, which see meetings through the same rules. */

export async function listOf(
  meetings: MeetingsRepository,
  agencyId: string,
  viewer: MeetingViewer,
  query: MeetingsQuery,
): Promise<MeetingList> {
  const now = new Date();
  const { from, to } = rangeOf(query);
  const [inRange, open] = await Promise.all([
    meetings.between(agencyId, viewer, from, to),
    meetings.upcoming(agencyId, viewer, now),
  ]);
  return {
    items: inRange.map((row) => toMeeting(row, viewer, now)),
    counts: countsOf(open.map((row) => toMeeting(row, viewer, now))),
  };
}

export async function upcomingOf(
  meetings: MeetingsRepository,
  agencyId: string,
  viewer: MeetingViewer,
): Promise<MeetingList> {
  const now = new Date();
  const items = (await meetings.upcoming(agencyId, viewer, now)).map((row) =>
    toMeeting(row, viewer, now),
  );
  return { items, counts: countsOf(items) };
}

/** What was cancelled or declined lately, for the Cancelled lists. */
export async function calledOffOf(
  meetings: MeetingsRepository,
  agencyId: string,
  viewer: MeetingViewer,
): Promise<Meeting[]> {
  const now = new Date();
  const since = new Date(now.getTime() - CALLED_OFF_LIST_DAYS * DAY_MS);
  return (await meetings.calledOff(agencyId, viewer, since)).map((row) =>
    toMeeting(row, viewer, now),
  );
}

export async function visibleMeeting(
  meetings: MeetingsRepository,
  agencyId: string,
  viewer: MeetingViewer,
  id: string,
): Promise<MeetingRecord> {
  const meeting = isUuid(id) ? await meetings.find(agencyId, viewer, id) : null;
  if (!meeting) throw notFound();
  return meeting;
}
