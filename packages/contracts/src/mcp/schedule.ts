import { z } from "zod";
import { announcementSchema } from "../announcements/replies";
import { readPage, readPageOf } from "./paging";

export const scheduleInput = z.strictObject({ page: readPage });
export const meetingSchedule = readPageOf(
  z.strictObject({
    id: z.uuid(),
    topic: z.string(),
    attendeeName: z.string(),
    /** Both null while a client's request waits for a time. */
    startsAt: z.iso.datetime().nullable(),
    durationMinutes: z.number().int().positive().nullable(),
    status: z.enum(["pending", "confirmed"]),
  }),
);
export const noticeCategories = ["calendar", "projects", "announcements"] as const;
export const noticeMetadata = readPageOf(
  z.strictObject({
    id: z.uuid(),
    category: z.enum(noticeCategories),
    createdAt: z.iso.datetime(),
    announcementId: z.uuid().optional(),
    unread: z.boolean(),
  }),
);
export const workInput = z.strictObject({});
export const workSummary = z.strictObject({
  day: z.iso.date(),
  assignedPhases: z.number().int().nonnegative(),
  meetingsToday: z.number().int().nonnegative().optional(),
  unreadNotifications: z.number().int().nonnegative().optional(),
});
export const sentAnnouncementsOutput = readPageOf(
  announcementSchema
    .pick({ id: true, audience: true, title: true, sentBy: true, createdAt: true, editedAt: true })
    .extend({ recipients: z.number().int().nonnegative(), alsoByEmail: z.boolean() })
    .strict(),
);
export const announcementOutput = announcementSchema
  .pick({ title: true, body: true, eventDate: true, sentBy: true })
  .strict();
