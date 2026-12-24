import { z } from "zod";
import { pageOf } from "../shared/paging";
import { ANNOUNCEMENT_AUDIENCES } from "./requests";

/** An announcement as a recipient, or its sender, reads it. */
export const announcementSchema = z.object({
  id: z.uuid(),
  audience: z.enum(ANNOUNCEMENT_AUDIENCES),
  title: z.string(),
  body: z.string(),
  eventDate: z.iso.date().nullable(),
  imageUrl: z.string().nullable(),
  sentBy: z.string(),
  createdAt: z.iso.datetime({ offset: true }),
  /** When it was last changed after sending, if it was. */
  editedAt: z.iso.datetime({ offset: true }).nullable(),
});
export type Announcement = z.infer<typeof announcementSchema>;

/** An announcement opened on its own. */
export const openedAnnouncementSchema = announcementSchema.extend({
  /** Whether the reader may edit and delete it. */
  canManage: z.boolean(),
});
export type OpenedAnnouncement = z.infer<typeof openedAnnouncementSchema>;

/** An announcement as whoever manages it sees it. */
export const managedAnnouncementSchema = announcementSchema.extend({
  /** How many people it has reached in the portal. */
  recipients: z.number().int().nonnegative(),
  emailed: z.boolean(),
  version: z.number().int().positive(),
});
export type ManagedAnnouncement = z.infer<typeof managedAnnouncementSchema>;

/** Staff by name, or client companies by name. */
const recipientOptionSchema = z.object({ id: z.uuid(), name: z.string() });
export type AnnouncementRecipientOption = z.infer<typeof recipientOptionSchema>;

/** One of them with the people it went to. Never sent to its recipients. */
export const managedAnnouncementDetailSchema = managedAnnouncementSchema.extend({
  everyone: z.boolean(),
  /** False for an older announcement whose list may have lost people. */
  peopleComplete: z.boolean(),
  people: z.array(recipientOptionSchema),
  /** Who else in the same audience it could go to now. */
  addable: z.array(recipientOptionSchema),
});
export type ManagedAnnouncementDetail = z.infer<typeof managedAnnouncementDetailSchema>;

export const sentAnnouncementsPageSchema = pageOf(managedAnnouncementSchema);
export type SentAnnouncementsPage = z.infer<typeof sentAnnouncementsPageSchema>;

export const announcementSentSchema = z.object({
  id: z.uuid(),
  /** How many people it reached in the portal. */
  recipients: z.number().int().nonnegative(),
});
export type AnnouncementSent = z.infer<typeof announcementSentSchema>;

/** Who can be picked: staff by name, or client companies by name. */
export const announcementRecipientOptionsSchema = z.object({
  items: z.array(recipientOptionSchema),
});
export type AnnouncementRecipientOptions = z.infer<typeof announcementRecipientOptionsSchema>;
