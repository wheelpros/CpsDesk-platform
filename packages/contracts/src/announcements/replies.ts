import { z } from "zod";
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
});
export type Announcement = z.infer<typeof announcementSchema>;

export const announcementSentSchema = z.object({
  id: z.uuid(),
  /** How many people it reached in the portal. */
  recipients: z.number().int().nonnegative(),
});
export type AnnouncementSent = z.infer<typeof announcementSentSchema>;

/** Who can be picked: staff by name, or client companies by name. */
export const announcementRecipientOptionsSchema = z.object({
  items: z.array(z.object({ id: z.uuid(), name: z.string() })),
});
export type AnnouncementRecipientOptions = z.infer<typeof announcementRecipientOptionsSchema>;
