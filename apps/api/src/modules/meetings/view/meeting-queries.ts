import type { MeetingList, MeetingsQuery } from "@cpsdesk/contracts";
import { isUuid, notFound } from "../../../core/http/not-found";
import { countsOf, toMeeting } from "./meeting-view";
import type { MeetingViewer } from "./meeting-viewer";
import type { MeetingRecord } from "../meeting-record";
import type { MeetingsRepository } from "../meetings.repository";
import { rangeOf } from "../rules/time";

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
