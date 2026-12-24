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

/**
 * Who a sent announcement should be with from now on: everyone in its audience,
 * or the full list by id. Leaving someone listed out takes it away from them.
 */
export const announcementRecipientsSchema = z
  .strictObject({
    everyone: z.boolean(),
    recipientIds: z.array(z.uuid()).max(ANNOUNCEMENT_MAX_CHOSEN).default([]),
  })
  .refine((input) => input.everyone === (input.recipientIds.length === 0), {
    message: "Choose everyone, or pick at least one person",
    path: ["recipientIds"],
  });
export type AnnouncementRecipients = z.infer<typeof announcementRecipientsSchema>;

/** Without `recipients` it stays with whoever has it. The team or clients never changes. */
export const editAnnouncementSchema = z.object({
  ...message,
  eventDate,
  version: z.number().int().positive(),
  recipients: announcementRecipientsSchema.optional(),
});
export type EditAnnouncement = z.infer<typeof editAnnouncementSchema>;

export const announcementRecipientsQuerySchema = z.object({
  audience: z.enum(ANNOUNCEMENT_AUDIENCES).catch("team"),
});
export type AnnouncementRecipientsQuery = z.infer<typeof announcementRecipientsQuerySchema>;
