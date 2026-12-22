import type { Meeting } from "@cpsdesk/contracts";
import type { MeetingFormValues } from "./meeting-form-schema";
import { browserZone } from "@/shared/lib/time/time-zones";
import { instantOf } from "../meeting-time";
import { staffMeetingsApi } from "../meetings-api";

/** Books or changes a meeting; force books it over another of the host's. */
export async function saveMeeting(
  meeting: Meeting | null,
  input: MeetingFormValues,
  force: boolean,
) {
  const timing = {
    topic: input.topic,
    notes: input.notes,
    startsAt: instantOf(input.date, input.time),
    durationMinutes: input.duration,
    timeZone: browserZone(),
    force,
  };
  if (meeting) {
    return staffMeetingsApi.edit(meeting.id, {
      ...timing,
      memberId: input.member?.id,
      version: meeting.version,
    });
  }
  const attendee =
    input.kind === "client"
      ? {
          kind: "client" as const,
          clientAccountId: input.client!.id,
          memberId: input.member?.id ?? null,
        }
      : { kind: "guest" as const, name: input.guestName, email: input.guestEmail };
  return staffMeetingsApi.create({ ...timing, mode: input.mode, attendee });
}
