import { z } from "zod";
import { readPage, readPageOf } from "./paging";

export const scheduleInput = z.strictObject({ page: readPage });
export const meetingSchedule = readPageOf(
  z.strictObject({
    id: z.uuid(),
    startsAt: z.iso.datetime(),
    durationMinutes: z.number().int().positive(),
    status: z.enum(["pending", "confirmed"]),
  }),
);
export const noticeCategories = ["calendar", "projects"] as const;
export const noticeMetadata = readPageOf(
  z.strictObject({
    id: z.uuid(),
    category: z.enum(noticeCategories),
    createdAt: z.iso.datetime(),
    unread: z.boolean(),
  }),
);
export const workInput = z.strictObject({});
export const workSummary = z.strictObject({
  day: z.iso.date(),
  meetingsToday: z.number().int().nonnegative().optional(),
  unreadNotifications: z.number().int().nonnegative().optional(),
});
