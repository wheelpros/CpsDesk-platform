/* What staff send about a client. */
import { z } from "zod";
import {
  emailSchema,
  optionalText,
  phoneSchema,
  websiteSchema,
  whatsappSchema,
} from "../shared/contact-fields";
import { CLIENT_NOTE_MAX_LENGTH, COMPANY_NAME_MAX_LENGTH, DESCRIPTION_MAX_LENGTH } from "./limits";

/**
 * Staff bringing in a client themselves: the company and its owner, who
 * gets an email to choose a password.
 */
export const inviteClientSchema = z.object({
  company: z.string().trim().min(1).max(COMPANY_NAME_MAX_LENGTH),
  ownerName: z.string().trim().min(1).max(150),
  ownerEmail: emailSchema,
});
export type InviteClient = z.infer<typeof inviteClientSchema>;

/** Staff editing the details on a client's profile. Name and email stay the client's own. */
export const updateClientDetailsSchema = z.object({
  company: z.string().trim().min(1).max(COMPANY_NAME_MAX_LENGTH),
  phone: phoneSchema,
  whatsapp: whatsappSchema,
  website: websiteSchema,
  description: optionalText(DESCRIPTION_MAX_LENGTH),
});
export type UpdateClientDetails = z.infer<typeof updateClientDetailsSchema>;
export type UpdateClientDetailsInput = z.input<typeof updateClientDetailsSchema>;

/** The viewer's private note. Saving an empty one removes it. */
export const clientNoteSchema = z.object({
  body: z.string().max(CLIENT_NOTE_MAX_LENGTH),
});
export type ClientNote = z.infer<typeof clientNoteSchema>;

/**
 * Deleting a client is typed out, and names the owner's email the page
 * showed, so a page left open after the owner changed can't delete the
 * wrong company.
 */
export const deleteClientSchema = z.object({
  confirm: z.literal("DELETE"),
  ownerEmail: z.string().max(254).nullable(),
});
export type DeleteClient = z.infer<typeof deleteClientSchema>;

/** Typed out, because the new owner takes over the team and the company details. */
export const changeOwnerSchema = z.object({
  personId: z.uuid(),
  confirm: z.literal("OWNER"),
});
export type ChangeOwner = z.infer<typeof changeOwnerSchema>;

export const mergeClientsSchema = z.object({
  from: z.uuid(),
  confirm: z.literal("MERGE"),
});
export type MergeClients = z.infer<typeof mergeClientsSchema>;

export const addClientStaffSchema = z.object({ userId: z.uuid() });
export type AddClientStaff = z.infer<typeof addClientStaffSchema>;
