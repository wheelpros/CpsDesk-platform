import { z } from "zod";
import { readPage, readPageOf, recordInput } from "./paging";
import { calendarQuerySchema } from "../dashboard/requests";
import { calendarItemSchema } from "../dashboard/replies";
import { meetingSchema, meetingListSchema } from "../meetings/replies";
import { MEETING_DURATIONS } from "../meetings/limits";
import { timeZoneSchema } from "../shared/time-zone";
import { projectStatsSchema, clientProjectSchema } from "../projects/replies";
import {
  myFormSchema,
  myFormPageSchema,
  formResponseSchema,
  formAnswerSchema,
} from "../forms/replies";
import { myTeamSchema } from "../profile/replies";
import { contentCardSchema } from "../content/replies";
import { threadInput, threadOutput, contactsOutput, chatsOutput } from "../messages/mcp";

export const accountOverview = z.object({
  projects: projectStatsSchema,
  forms: myFormPageSchema.shape.counts,
  meetings: meetingListSchema.shape.counts,
});
export const accountMeeting = meetingSchema
  .pick({
    id: true,
    topic: true,
    startsAt: true,
    endsAt: true,
    durationMinutes: true,
    timeZone: true,
    status: true,
    requestedBy: true,
    viewerState: true,
    actions: true,
  })
  .extend({ host: z.object({ name: z.string() }).nullable() });
export const accountCalendarInput = calendarQuerySchema
  .safeExtend({
    page: readPage,
    duration: z.literal(MEETING_DURATIONS).optional(),
    zone: timeZoneSchema.optional(),
  })
  .strict();
const slot = z.object({ startsAt: z.iso.datetime() });
export const accountCalendar = z.object({
  milestones: readPageOf(calendarItemSchema),
  meetings: readPageOf(accountMeeting),
  openTimes: readPageOf(slot).extend({ timeZone: timeZoneSchema }).optional(),
});
export const bookingsInput = z.strictObject({
  page: readPage,
  id: recordInput.shape.id.optional(),
  slotPage: readPage,
});
export const accountBookings = z.object({
  items: z
    .array(
      z.object({
        id: z.uuid(),
        topic: z.string(),
        hostName: z.string(),
        state: z.enum(["open", "closed", "picked"]),
        durationMinutes: z.int(),
        windowFrom: z.iso.date(),
        windowTo: z.iso.date(),
        timeZone: timeZoneSchema,
        slots: readPageOf(slot).optional(),
      }),
    )
    .max(10),
  hasMore: z.boolean(),
});
export const accountForm = myFormSchema
  .pick({
    id: true,
    title: true,
    status: true,
    description: true,
    version: true,
    sections: true,
    draft: true,
  })
  .extend({
    uploads: z.array(z.object({ id: z.uuid(), questionId: z.uuid(), name: z.string() })),
    response: formResponseSchema
      .extend({
        answers: z.array(formAnswerSchema.omit({ file: true })),
      })
      .nullable(),
  });
export const accountProject = clientProjectSchema.omit({ imageUrl: true });
export const accountContent = readPageOf(
  contentCardSchema.pick({
    id: true,
    title: true,
    type: true,
    platform: true,
    shape: true,
    stage: true,
    approval: true,
    date: true,
    time: true,
    updatedAt: true,
  }),
);
export const accountTeam = myTeamSchema.extend({
  people: z.array(myTeamSchema.shape.people.element.omit({ photoUrl: true })),
});
export const accountMessagesInput = threadInput.partial().extend({ page: readPage }).strict();
export const accountMessages = z.object({
  chats: chatsOutput.optional(),
  contacts: contactsOutput.optional(),
  thread: threadOutput.optional(),
});
