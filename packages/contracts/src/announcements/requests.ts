import { z } from "zod";
import {
  ANNOUNCEMENT_BODY_MAX_LENGTH,
  ANNOUNCEMENT_MAX_CHOSEN,
  ANNOUNCEMENT_TITLE_MAX_LENGTH,
} from "./limits";

/** The team is the agency's staff; clients are client companies, reached through their owner. */
export const ANNOUNCEMENT_AUDIENCES = ["team", "clients"] as const;
export type AnnouncementAudience = (typeof ANNOUNCEMENT_AUDIENCES)[number];

const message = {
  title: z.string().trim().min(1).max(ANNOUNCEMENT_TITLE_MAX_LENGTH),
  body: z.string().trim().min(1).max(ANNOUNCEMENT_BODY_MAX_LENGTH),
};
const eventDate = z.iso.date().nullable();

/**
 * A new announcement. With `everyone` off, `recipientIds` names staff for the
 * team, or client companies for clients.
 */
export const sendAnnouncementSchema = z
  .object({
    audience: z.enum(ANNOUNCEMENT_AUDIENCES),
    everyone: z.boolean(),
    recipientIds: z.array(z.uuid()).max(ANNOUNCEMENT_MAX_CHOSEN).default([]),
    ...message,
    eventDate: eventDate.default(null),
    email: z.boolean(),
  })
  .refine((input) => input.everyone || input.recipientIds.length > 0, {
    message: "Pick at least one person",
    path: ["recipientIds"],
  });
export type SendAnnouncement = z.infer<typeof sendAnnouncementSchema>;

/** Who it went to is fixed once sent, so an edit only changes what it says. */
export const editAnnouncementSchema = z.object({ ...message, eventDate });
export type EditAnnouncement = z.infer<typeof editAnnouncementSchema>;

export const announcementRecipientsQuerySchema = z.object({
  audience: z.enum(ANNOUNCEMENT_AUDIENCES).catch("team"),
});
export type AnnouncementRecipientsQuery = z.infer<typeof announcementRecipientsQuerySchema>;
