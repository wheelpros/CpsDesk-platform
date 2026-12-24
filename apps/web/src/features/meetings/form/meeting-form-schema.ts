import {
  hasTime,
  MEETING_NOTES_MAX_LENGTH,
  MEETING_TOPIC_MAX_LENGTH,
  type Meeting,
} from "@cpsdesk/contracts";
import { z } from "zod";
import { emailField } from "@/features/auth/fields";
import { today } from "@/shared/calendar/calendar-grid";
import type { Duration } from "../pickers/duration-select";
import { addDays, clockOf, dayOf } from "../meeting-time";

export const meetingForm = z
  .object({
    mode: z.enum(["direct", "proposal"]),
    kind: z.enum(["client", "guest"]),
    client: z.object({ id: z.string(), name: z.string() }).nullable(),
    /** Who there it's with; null leaves it to the account's owner. */
    member: z.object({ id: z.string(), name: z.string() }).nullable(),
    guestName: z.string().trim().max(150, "meetings.form.tooLong"),
    guestEmail: z.string(),
    topic: z
      .string()
      .trim()
      .min(1, "meetings.form.topicRequired")
      .max(MEETING_TOPIC_MAX_LENGTH, "meetings.form.tooLong"),
    notes: z.string().max(MEETING_NOTES_MAX_LENGTH, "meetings.form.tooLong"),
    date: z.string().min(1, "meetings.form.dateRequired"),
    time: z.string().regex(/^\d{2}:\d{2}$/, "meetings.form.timeRequired"),
    duration: z.custom<Duration>(),
  })
  .superRefine((values, ctx) => {
    if (values.kind === "client" && !values.client) {
      ctx.addIssue({ code: "custom", path: ["client"], message: "meetings.form.clientRequired" });
    }
    if (values.kind === "guest") {
      if (!values.guestName.trim()) {
        ctx.addIssue({
          code: "custom",
          path: ["guestName"],
          message: "meetings.form.nameRequired",
        });
      }
      const email = emailField.safeParse(values.guestEmail);
      if (!email.success) {
        ctx.addIssue({
          code: "custom",
          path: ["guestEmail"],
          message: email.error.issues[0]!.message,
        });
      }
    }
  });
export type MeetingFormValues = z.infer<typeof meetingForm>;

export const blankMeeting = (): MeetingFormValues => ({
  mode: "direct",
  kind: "client",
  client: null,
  member: null,
  guestName: "",
  guestEmail: "",
  topic: "",
  notes: "",
  date: addDays(today(), 1),
  time: "10:00",
  duration: 30,
});

export function meetingValuesOf(meeting: Meeting): MeetingFormValues {
  const { attendee } = meeting;
  const values = {
    ...blankMeeting(),
    ...(attendee.kind === "client" && { client: attendee, member: attendee.member }),
    topic: meeting.topic,
    notes: meeting.notes ?? "",
  };
  if (!hasTime(meeting)) {
    return { ...values, mode: "proposal", member: values.member ?? meeting.requester };
  }
  return {
    ...values,
    date: dayOf(meeting.startsAt),
    time: clockOf(meeting.startsAt),
    duration: meeting.durationMinutes as Duration,
  };
}
